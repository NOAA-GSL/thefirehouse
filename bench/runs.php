<?php
/**
 * One run for the prompt bench: the request Analyze results sends, with the prompt
 * read from a file, and the synthesis screen's check on the reply. Prints the run as
 * JSON.
 *
 * The bench's run.sh runs it through WP-CLI on the local WordPress, never on GSL's
 * sites, as
 * `wp eval-file /var/www/bench/runs.php <prompt file> <model> <label>`.
 *
 * Everything that decides what the model reads is the plugin's own code, so a run
 * here is one the synthesis screen could have made with that prompt saved on
 * FireHouse → Settings: the published projects and topic areas
 * (Synthesis_Screen::published()), the source's parts (Notebook_Source::parts()), the
 * markers and fixed instructions (Analysis::messages()), the model's settings
 * (Agent_Platform::ask()), and the JSON and the check (Analysis::outcome(),
 * Synthesis::check()).
 *
 * @package Firehouse
 */

use Firehouse\Agent_Platform;
use Firehouse\Analysis;
use Firehouse\Store;
use Firehouse\Synthesis_Screen;
use Firehouse\Domain\Notebook_Source;
use Firehouse\Domain\Synthesis;
use Firehouse\Survey\Submission;

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( 1 );
}

// WP-CLI's eval-file passes the words after the file as $args.
list( $firehouse_bench_file, $firehouse_bench_model, $firehouse_bench_label ) = array_pad( $args, 3, '' );

if ( '' === $firehouse_bench_file || ! is_readable( $firehouse_bench_file ) ) {
	WP_CLI::error( 'Give a prompt file the container can read.' );
}
if ( ! Agent_Platform::offered( $firehouse_bench_model ) ) {
	WP_CLI::error( 'Give one of the models the synthesis screen offers: ' . implode( ', ', array_keys( Agent_Platform::MODELS ) ) . '.' );
}
if ( ! Agent_Platform::configured() ) {
	WP_CLI::error( 'This WordPress has no Google API key (docs/development.md, "Analyze results needs a Google API key").' );
}

// Read as FireHouse → Settings keeps a typed prompt (Settings::prompt()): its lines
// kept, trimmed, and refused with a character that doesn't show or past the limit, so
// the site could have run whatever runs here.
$firehouse_bench_prompt = (string) file_get_contents( $firehouse_bench_file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- A local file.
if ( 1 !== preg_match( '//u', $firehouse_bench_prompt ) ) {
	WP_CLI::error( 'The prompt file isn\'t UTF-8 text.' );
}
$firehouse_bench_prompt = str_replace( array( "\r\n", "\r" ), "\n", $firehouse_bench_prompt );
if ( 1 === preg_match( Submission::HIDDEN, $firehouse_bench_prompt, $firehouse_bench_found ) ) {
	WP_CLI::error( 'The prompt has a character that doesn\'t show (' . Synthesis::hidden( $firehouse_bench_found[0] ) . '), which FireHouse → Settings refuses.' );
}
$firehouse_bench_prompt = trim( $firehouse_bench_prompt );
if ( '' === $firehouse_bench_prompt ) {
	WP_CLI::error( 'The prompt file is empty.' );
}
if ( mb_strlen( $firehouse_bench_prompt ) > Analysis::LONGEST_PROMPT ) {
	WP_CLI::error( 'The prompt is longer than FireHouse → Settings allows (' . Analysis::LONGEST_PROMPT . ' characters).' );
}

list( $firehouse_bench_projects, $firehouse_bench_topics ) = Synthesis_Screen::published();
$firehouse_bench_parts                                     = Notebook_Source::parts( $firehouse_bench_projects, $firehouse_bench_topics );
if ( array() === $firehouse_bench_parts['projects'] ) {
	WP_CLI::error( 'No project is published on this WordPress.' );
}
$firehouse_bench_unseen = Analysis::unseen( $firehouse_bench_parts );
if ( null !== $firehouse_bench_unseen ) {
	WP_CLI::error( $firehouse_bench_unseen );
}

// Every project, as the synthesis screen's check reads them (Synthesis_Screen::projects()),
// and each one's slug by the post ID a checked need names it by.
$firehouse_bench_public = array_map(
	'intval',
	get_posts(
		Store::public_projects_query(
			array(
				'fields'      => 'ids',
				'numberposts' => -1,
			)
		)
	)
);
$firehouse_bench_all    = array();
$firehouse_bench_slugs  = array();
$firehouse_bench_names  = array();
foreach ( Store::projects() as $firehouse_bench_project ) {
	$firehouse_bench_slug  = (string) ( $firehouse_bench_project['fields']['slug'] ?? '' );
	$firehouse_bench_id    = (string) ( $firehouse_bench_project['fields']['id'] ?? '' );
	$firehouse_bench_shown = in_array( $firehouse_bench_project['post_id'], $firehouse_bench_public, true );
	$firehouse_bench_all[] = array(
		'ref'    => $firehouse_bench_project['post_id'],
		'slug'   => $firehouse_bench_slug,
		'id'     => $firehouse_bench_id,
		'title'  => (string) ( $firehouse_bench_project['fields']['title'] ?? '' ),
		'public' => $firehouse_bench_shown,
	);
	$firehouse_bench_slugs[ (string) $firehouse_bench_project['post_id'] ] = $firehouse_bench_slug;
	// Each name the check takes for a published project, its page slug or response ID,
	// to its slug: the tabulator reads the projects of a draft that fails the check by it.
	if ( $firehouse_bench_shown && '' !== $firehouse_bench_slug ) {
		$firehouse_bench_names[ $firehouse_bench_slug ] = $firehouse_bench_slug;
		if ( '' !== $firehouse_bench_id ) {
			$firehouse_bench_names[ $firehouse_bench_id ] = $firehouse_bench_slug;
		}
	}
}

$firehouse_bench_started = time();
$firehouse_bench_reply   = Agent_Platform::ask(
	$firehouse_bench_model,
	Analysis::messages( $firehouse_bench_parts, $firehouse_bench_prompt, Analysis::key( $firehouse_bench_parts ) )
);
$firehouse_bench_run     = array(
	'label'    => $firehouse_bench_label,
	'model'    => $firehouse_bench_model,
	'prompt'   => array(
		'file'   => basename( $firehouse_bench_file ),
		'sha256' => hash( 'sha256', $firehouse_bench_prompt ),
	),
	'projects' => count( $firehouse_bench_parts['projects'] ),
	// What the model read, so runs made before and after a project changed aren't
	// compared as if they read the same text.
	'source'   => hash( 'sha256', $firehouse_bench_parts['intro'] . "\n" . implode( "\n", $firehouse_bench_parts['projects'] ) ),
	'names'    => (object) $firehouse_bench_names,
	'started'  => gmdate( 'c', $firehouse_bench_started ),
	'seconds'  => time() - $firehouse_bench_started,
) + Analysis::outcome( $firehouse_bench_reply );

if ( 'done' === $firehouse_bench_run['state'] ) {
	$firehouse_bench_check        = Synthesis::check( $firehouse_bench_run['json'], $firehouse_bench_all );
	$firehouse_bench_run['check'] = array(
		'problems' => $firehouse_bench_check['problems'],
		// The needs as checked, each project by its slug. Empty when the check found a problem.
		'needs'    => array_map(
			static fn( array $needs ): array => array_map(
				static fn( array $need ): array => array(
					'text'     => $need['text'],
					'mentions' => $need['mentions'],
					'projects' => array_map( static fn( int $ref ): string => $firehouse_bench_slugs[ (string) $ref ] ?? (string) $ref, $need['projects'] ),
				),
				$needs
			),
			$firehouse_bench_check['needs']
		),
	);
}

WP_CLI::line( (string) wp_json_encode( $firehouse_bench_run, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) );
