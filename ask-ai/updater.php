<?php
// Based on c0dx-dev/tgnotify (MIT). See THIRD-PARTY.txt.
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/** GitHub release updates. Uses WordPress' native plugin upgrader. */
final class C0DX_Ask_AI_Updater {
    private const URI = 'https://github.com/c0dx-dev/ask-ai';
    private const API = 'https://api.github.com/repos/c0dx-dev/ask-ai/releases';
    private const PLUGIN = 'ask-ai/ask-ai.php';
    private const TAG = '/^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-(?:alpha|beta|rc)\.[1-9][0-9]*)?$/D';

    public static function register(): void {
        add_filter( 'update_plugins_github.com', [ self::class, 'check' ], 10, 4 );
        add_filter( 'site_transient_update_plugins', [ self::class, 'filter_cached' ] );
        add_filter( 'upgrader_pre_download', [ self::class, 'download' ], 10, 4 );
        add_filter( 'upgrader_source_selection', [ self::class, 'validate_source' ], 10, 4 );
        add_filter( 'auto_update_plugin', [ self::class, 'auto_update' ], 10, 2 );
        add_filter( 'update_plugin_complete_actions', [ self::class, 'update_complete_actions' ], 10, 2 );
        add_filter( 'plugin_action_links_' . self::PLUGIN, [ self::class, 'action_link' ] );
        add_filter( 'network_admin_plugin_action_links_' . self::PLUGIN, [ self::class, 'action_link' ] );
        add_action( 'admin_post_c0dx_ask_ai_check_updates', [ self::class, 'force_check' ] );
        add_action( 'admin_notices', [ self::class, 'check_notice' ] );
        add_action( 'network_admin_notices', [ self::class, 'check_notice' ] );
    }

    public static function channel(): string {
        return defined( 'C0DX_ASK_AI_UPDATE_CHANNEL' ) && 'testing' === C0DX_ASK_AI_UPDATE_CHANNEL ? 'testing' : 'stable';
    }

    private static function cache_key(): string {
        return 'c0dx_ask_ai_update_' . self::channel() . '_v2';
    }

    /** Reject unrecognized versions, metadata and assets. */
    public static function select( array $releases, string $channel ): ?array {
        $best = null;
        foreach ( $releases as $release ) {
            if ( ! is_array( $release ) || false !== ( $release['draft'] ?? null ) || ! is_bool( $release['prerelease'] ?? null ) || empty( $release['published_at'] ) ) {
                continue;
            }
            $tag = $release['tag_name'] ?? null;
            if ( ! is_string( $tag ) || ! preg_match( self::TAG, $tag ) ) {
                continue;
            }
            $pre = str_contains( $tag, '-' );
            if ( $pre !== $release['prerelease'] || ( $pre && 'testing' !== $channel ) ) {
                continue;
            }
            $assets = $release['assets'] ?? [];
            if ( ! is_array( $assets ) ) {
                continue;
            }
            foreach ( $assets as $asset ) {
                if ( ! is_array( $asset ) || 'ask-ai.zip' !== ( $asset['name'] ?? null ) || 'uploaded' !== ( $asset['state'] ?? null ) ) {
                    continue;
                }
                $url = self::URI . '/releases/download/' . $tag . '/ask-ai.zip';
                $digest = $asset['digest'] ?? null;
                $label = $asset['label'] ?? null;
                if ( $url !== ( $asset['browser_download_url'] ?? null ) || ! is_string( $digest ) || ! preg_match( '/^sha256:[a-f0-9]{64}$/D', $digest ) ||
                    ! is_string( $label ) || ! preg_match( '/^wp=([0-9]+\.[0-9]+(?:\.[0-9]+)?);php=([0-9]+\.[0-9]+(?:\.[0-9]+)?)$/D', $label, $requirements ) ) {
                    continue;
                }
                $version = substr( $tag, 1 );
                if ( null === $best || version_compare( $version, $best['version'], '>' ) ) {
                    $best = [
                        'id' => self::URI, 'slug' => 'ask-ai', 'version' => $version,
                        'url' => self::URI . '/releases/tag/' . $tag, 'package' => $url,
                        'requires' => $requirements[1], 'requires_php' => $requirements[2],
                        'c0dx_ask_ai_channel' => $channel, 'c0dx_ask_ai_digest' => substr( $digest, 7 ),
                        'c0dx_ask_ai_prerelease' => $pre,
                    ];
                }
            }
        }
        return $best;
    }

    private static function release(): ?array {
        $key = self::cache_key();
        $cached = get_site_transient( $key );
        if ( is_array( $cached ) && array_key_exists( 'release', $cached ) ) {
            return is_array( $cached['release'] ) ? $cached['release'] : null;
        }
        $channel = self::channel();
        $url = self::API . ( 'testing' === $channel ? '?per_page=100' : '/latest' );
        $response = wp_safe_remote_get( $url, [
            'timeout' => 10, 'redirection' => 0, 'limit_response_size' => 4 * 1024 * 1024,
            'headers' => [ 'Accept' => 'application/vnd.github+json', 'User-Agent' => 'c0dx-Ask-AI-Updater', 'X-GitHub-Api-Version' => '2022-11-28' ],
        ] );
        $candidate = null;
        $status = 'error';
        $code = 0;
        if ( ! is_wp_error( $response ) ) {
            $code = (int) wp_remote_retrieve_response_code( $response );
            if ( 404 === $code && 'stable' === $channel ) {
                $status = 'not_found';
            } elseif ( 200 === $code ) {
                $data = json_decode( wp_remote_retrieve_body( $response ), true );
                if ( is_array( $data ) && ( 'testing' !== $channel || array_values( $data ) === $data ) ) {
                    $releases = 'testing' === $channel ? $data : [ $data ];
                    $candidate = self::select( $releases, $channel );
                    $status = $candidate ? 'ok' : ( [] === $releases ? 'empty' : 'no_package' );
                }
            }
        }
        // Cache empty and failed checks too; an explicit admin check can bypass this.
        set_site_transient( $key, [ 'release' => $candidate, 'status' => $status, 'code' => $code, 'checked_at' => time() ], DAY_IN_SECONDS );
        return $candidate;
    }

    /** Read cached state only. Rendering the admin page never queries GitHub. */
    public static function status( string $version ): array {
        $cached = get_site_transient( self::cache_key() );
        $result = [ 'state' => 'unchecked', 'checked_at' => 0, 'version' => '', 'code' => 0 ];
        if ( ! is_array( $cached ) || ! isset( $cached['status'], $cached['checked_at'] ) ) {
            return $result;
        }
        $result['state'] = $cached['status'];
        $result['checked_at'] = (int) $cached['checked_at'];
        $result['code'] = (int) ( $cached['code'] ?? 0 );
        $candidate = $cached['release'] ?? null;
        if ( is_array( $candidate ) ) {
            $result['version'] = $candidate['version'];
            $result['state'] = ! version_compare( $candidate['version'], $version, '>' ) ? 'current'
                : ( self::compatible( $candidate ) ? 'available' : 'incompatible' );
        }
        return $result;
    }

    private static function installed_version(): string {
        $data = get_file_data( __DIR__ . '/ask-ai.php', [ 'version' => 'Version' ] );
        return $data['version'];
    }

    private static function status_message( array $status ): string {
        switch ( $status['state'] ) {
            case 'available':
                $message = sprintf( __( 'Update available: %s.', 'ask-ai' ), $status['version'] );
                if ( ! self::native_offer_available( $status['version'] ) ) {
                    $message .= ' ' . __( 'GitHub reports a newer release, but WordPress has not offered the update. Check access to WordPress.org and refresh the update check.', 'ask-ai' );
                }
                return $message;
            case 'current':
                return __( 'No newer version is available on this channel.', 'ask-ai' );
            case 'incompatible':
                return sprintf( __( 'Version %s requires a newer WordPress or PHP version.', 'ask-ai' ), $status['version'] );
            case 'empty':
                return __( 'No releases have been published on this channel.', 'ask-ai' );
            case 'not_found':
                return __( 'No stable release found (GitHub HTTP 404).', 'ask-ai' );
            case 'no_package':
                return __( 'No eligible release with a valid installation package was found.', 'ask-ai' );
            case 'error':
                return $status['code'] && 200 !== $status['code']
                    ? sprintf( __( 'Could not check for updates (GitHub HTTP %d).', 'ask-ai' ), $status['code'] )
                    : __( 'Could not check for updates. Check connectivity to GitHub and try again.', 'ask-ai' );
            default:
                return __( 'No recent update check. Check for updates to refresh the status.', 'ask-ai' );
        }
    }

    private static function check_url( string $destination ): string {
        return wp_nonce_url( admin_url( 'admin-post.php?action=c0dx_ask_ai_check_updates&return_to=' . $destination ), 'c0dx_ask_ai_check_updates' );
    }

    /** Link to core's single-plugin updater only when both cached states agree. */
    private static function native_update_url( array $status ): string {
        if ( ! current_user_can( 'update_plugins' ) || 'available' !== ( $status['state'] ?? null ) ||
            ! is_string( $status['version'] ?? null ) || ! self::native_offer_available( $status['version'] ) ) {
            return '';
        }
        $path = 'update.php?action=upgrade-plugin&plugin=' . rawurlencode( self::PLUGIN );
        $url = is_multisite() ? network_admin_url( $path ) : admin_url( $path );
        return wp_nonce_url( $url, 'upgrade-plugin_' . self::PLUGIN );
    }

    /** Preserve core's result/actions; offer a route back only on our own update. */
    public static function update_complete_actions( array $actions, string $plugin ): array {
        if ( self::PLUGIN === $plugin && current_user_can( 'update_plugins' ) && current_user_can( 'manage_options' ) ) {
            // In network admin the plugin settings belong to a site, not a network screen.
            // Network context may not have Ask AI active on the current site.
            if ( function_exists( 'is_plugin_active' ) && is_plugin_active( self::PLUGIN ) ) {
                $actions['c0dx_ask_ai_settings'] = '<a href="' . esc_url( admin_url( 'admin.php?page=ask-ai' ) ) .
                    '" target="_parent">' . esc_html__( 'Return to Ask AI settings', 'ask-ai' ) . '</a>';
            }
        }
        return $actions;
    }

    public static function render_status(): void {
        if ( ! current_user_can( 'update_plugins' ) ) {
            return;
        }
        $version = self::installed_version();
        $status = self::status( $version );
        $channel = 'testing' === self::channel() ? __( 'Testing', 'ask-ai' ) : __( 'Stable', 'ask-ai' );
        $url = self::native_update_url( $status );
        echo '<p><strong>GitHub · ' . esc_html( $version . ' · ' . $channel ) . '</strong> — ';
        echo esc_html( self::status_message( $status ) ) . '</p>';
        if ( $status['checked_at'] ) {
            echo '<p>' . esc_html__( 'Last checked', 'ask-ai' ) . ' · ' .
                esc_html( wp_date( get_option( 'date_format' ) . ' H:i', $status['checked_at'] ) ) . '</p>';
        }
        echo '<p>';
        echo '<a class="button" href="' . esc_url( self::check_url( 'settings' ) ) . '">' . esc_html__( 'Check for updates', 'ask-ai' ) . '</a> ';
        if ( $url ) {
            echo '<a class="button button-primary" href="' . esc_url( $url ) . '">' . esc_html__( 'Update', 'ask-ai' ) . '</a>';
        }
        echo '</p>';
    }

    public static function check_notice(): void {
        if ( ! current_user_can( 'update_plugins' ) || ! isset( $_GET['c0dx_ask_ai_checked'] ) || '1' !== $_GET['c0dx_ask_ai_checked'] ) {
            return;
        }
        $screen = get_current_screen();
        if ( ! $screen || ! in_array( $screen->id, [ 'plugins', 'plugins-network' ], true ) ) {
            return;
        }
        $status = self::status( self::installed_version() );
        $type = in_array( $status['state'], [ 'error', 'not_found', 'no_package', 'incompatible', 'unchecked' ], true ) ? 'warning' : 'info';
        printf( '<div class="notice notice-%s is-dismissible"><p><strong>Ask AI:</strong> %s</p></div>', esc_attr( $type ), esc_html( self::status_message( $status ) ) );
    }

    private static function compatible( array $candidate ): bool {
        global $wp_version;
        return isset( $candidate['requires'], $candidate['requires_php'] )
            && version_compare( $wp_version, $candidate['requires'], '>=' )
            && version_compare( PHP_VERSION, $candidate['requires_php'], '>=' );
    }

    public static function check( $update, array $plugin_data, string $plugin_file, array $locales = [] ) {
        if ( self::PLUGIN !== $plugin_file || self::URI !== ( $plugin_data['UpdateURI'] ?? null ) ) {
            return $update;
        }
        $candidate = self::release();
        if ( ! $candidate || ! self::compatible( $candidate ) || ! version_compare( $candidate['version'], $plugin_data['Version'], '>' ) ) {
            return false;
        }
        return $candidate;
    }

    /** Read the actual installed header, not a loaded constant or cached plugin list. */
    private static function is_newer( $version ): bool {
        $installed = self::installed_version();
        return is_string( $version ) && preg_match( self::TAG, 'v' . $version ) &&
            '' !== $installed && version_compare( $version, $installed, '>' );
    }

    /** Separate GitHub's result from a valid native WordPress update offer. */
    public static function native_offer_available( string $version ): bool {
        $updates = get_site_transient( 'update_plugins' );
        $item = $updates->response[ self::PLUGIN ] ?? null;
        return is_object( $item ) && $version === ( $item->new_version ?? null ) &&
            self::is_newer( $version ) && self::channel() === ( $item->c0dx_ask_ai_channel ?? null ) &&
            ! ( 'stable' === self::channel() && ! empty( $item->c0dx_ask_ai_prerelease ) ) &&
            self::compatible( (array) $item ) &&
            self::URI . '/releases/download/v' . $version . '/ask-ai.zip' === ( $item->package ?? null ) &&
            is_string( $item->c0dx_ask_ai_digest ?? null ) && preg_match( '/^[a-f0-9]{64}$/D', $item->c0dx_ask_ai_digest );
    }

    /** Never offer a cached update after switching channels or installing a newer version. */
    public static function filter_cached( $updates ) {
        if ( is_object( $updates ) && isset( $updates->response[ self::PLUGIN ] ) ) {
            $item = $updates->response[ self::PLUGIN ];
            if ( ! is_object( $item ) || self::channel() !== ( $item->c0dx_ask_ai_channel ?? null ) ||
                ( 'stable' === self::channel() && ! empty( $item->c0dx_ask_ai_prerelease ) ) || ! self::compatible( (array) $item ) ||
                ! self::is_newer( $item->new_version ?? null ) ) {
                unset( $updates->response[ self::PLUGIN ] );
            }
        }
        return $updates;
    }

    public static function auto_update( $update, $item ) {
        if ( self::PLUGIN === ( $item->plugin ?? null ) && ( 'testing' === self::channel() || ! empty( $item->c0dx_ask_ai_prerelease ) ) ) {
            return false;
        }
        return $update;
    }

    /** WP 6.8 bulk_upgrade passes plugin but omits action/type (default update). */
    private static function is_our_update( array $extra ): bool {
        return self::PLUGIN === ( $extra['plugin'] ?? null ) &&
            'update' === ( $extra['action'] ?? 'update' ) &&
            'plugin' === ( $extra['type'] ?? 'plugin' );
    }

    /** Verify GitHub's published digest before passing a local ZIP to WordPress. */
    public static function download( $reply, string $package, $upgrader, array $extra ) {
        if ( ! self::is_our_update( $extra ) ) {
            return $reply;
        }
        $updates = get_site_transient( 'update_plugins' );
        $item = $updates->response[ self::PLUGIN ] ?? null;
        if ( ! is_object( $item ) || $package !== ( $item->package ?? null ) ||
            self::channel() !== ( $item->c0dx_ask_ai_channel ?? null ) || ! self::compatible( (array) $item ) ||
            ! is_string( $item->c0dx_ask_ai_digest ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $item->c0dx_ask_ai_digest ) ||
            ! is_string( $item->new_version ?? null ) || ! preg_match( self::TAG, 'v' . $item->new_version ) ||
            self::URI . '/releases/download/v' . $item->new_version . '/ask-ai.zip' !== $package ||
            ( 'stable' === self::channel() && str_contains( $item->new_version, '-' ) ) ) {
            return new WP_Error( 'c0dx_ask_ai_update_metadata', __( 'Ask AI update metadata is missing or invalid. Check for updates again.', 'ask-ai' ) );
        }
        if ( ! self::is_newer( $item->new_version ) ) {
            return new WP_Error( 'c0dx_ask_ai_update_stale', __( 'Ask AI update is no longer newer than the installed version. Check for updates again.', 'ask-ai' ) );
        }
        if ( is_wp_error( $reply ) ) {
            return $reply;
        }
        if ( false !== $reply ) {
            return new WP_Error( 'c0dx_ask_ai_update_download', __( 'Ask AI cannot verify an overridden update download.', 'ask-ai' ) );
        }
        $file = download_url( $package, 120 );
        if ( is_wp_error( $file ) ) {
            return $file;
        }
        $hash = hash_file( 'sha256', $file );
        if ( ! is_string( $hash ) || ! hash_equals( $item->c0dx_ask_ai_digest, $hash ) ) {
            @unlink( $file );
            return new WP_Error( 'c0dx_ask_ai_update_checksum', __( 'Ask AI update checksum does not match.', 'ask-ai' ) );
        }
        return $file;
    }

    /** Validate the unpacked package before WordPress replaces the installed files. */
    public static function validate_source( $source, $remote_source, $upgrader, array $extra ) {
        if ( ! self::is_our_update( $extra ) || is_wp_error( $source ) ) {
            return $source;
        }
        global $wp_filesystem;
        $updates = get_site_transient( 'update_plugins' );
        $item = $updates->response[ self::PLUGIN ] ?? null;
        $path = rtrim( $source, '/\\' ) . '/';
        $header = $wp_filesystem->get_contents( $path . 'ask-ai.php' );
        if ( 'ask-ai' !== basename( rtrim( $source, '/\\' ) ) || ! is_object( $item ) ||
            ! is_string( $header ) || ! $wp_filesystem->is_file( $path . 'updater.php' ) ||
            ! preg_match( '/^\s*\*\s*Plugin Name:\s*c0dx: Ask AI\s*$/m', $header ) ||
            ! preg_match( '/^\s*\*\s*Version:\s*([^\r\n]+)$/m', $header, $version ) ||
            trim( $version[1] ) !== ( $item->new_version ?? null ) ||
            ! preg_match( '/^\s*\*\s*Requires at least:\s*([^\r\n]+)$/m', $header, $wp ) ||
            trim( $wp[1] ) !== ( $item->requires ?? null ) ||
            ! preg_match( '/^\s*\*\s*Requires PHP:\s*([^\r\n]+)$/m', $header, $php ) ||
            trim( $php[1] ) !== ( $item->requires_php ?? null ) ) {
            return new WP_Error( 'c0dx_ask_ai_update_package', __( 'The Ask AI update package has an unexpected structure or version.', 'ask-ai' ) );
        }
        if ( ! self::is_newer( $item->new_version ) ) {
            return new WP_Error( 'c0dx_ask_ai_update_stale', __( 'Ask AI update is no longer newer than the installed version. Check for updates again.', 'ask-ai' ) );
        }
        return $source;
    }

    public static function action_link( array $links ): array {
        if ( current_user_can( 'update_plugins' ) ) {
            $url = self::check_url( 'plugins' );
            $links[] = '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Check for updates', 'ask-ai' ) . '</a>';
        }
        return $links;
    }

    public static function force_check(): void {
        if ( ! current_user_can( 'update_plugins' ) ) {
            wp_die( esc_html__( 'You are not allowed to update plugins.', 'ask-ai' ), '', [ 'response' => 403 ] );
        }
        check_admin_referer( 'c0dx_ask_ai_check_updates' );
        delete_site_transient( self::cache_key() );
        // Run our check even if the WordPress.org update service is unavailable.
        self::release();
        delete_site_transient( 'update_plugins' );
        wp_update_plugins();
        $settings = isset( $_GET['return_to'] ) && 'settings' === $_GET['return_to'] && current_user_can( 'manage_options' );
        $destination = $settings ? admin_url( 'admin.php?page=ask-ai' ) : ( is_multisite() ? network_admin_url( 'plugins.php' ) : admin_url( 'plugins.php' ) );
        wp_safe_redirect( add_query_arg( 'c0dx_ask_ai_checked', '1', $destination ) );
        exit;
    }
}
