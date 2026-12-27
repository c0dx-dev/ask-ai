<?php
defined( 'ABSPATH' ) || exit;

// Keep the original option format readable by installations rolling back the plugin.
const C0DX_ASK_AI_PROVIDER_KEYS = [ 'chatgpt' => 'ChatGPT', 'alice' => 'Алиса AI' ];

function c0dx_ask_ai_storage( array $settings ): array {
    foreach ( $settings[1] as $i => $provider ) {
        $settings[1][ $i ][0] = C0DX_ASK_AI_PROVIDER_KEYS[ $provider[0] ];
    }
    return $settings;
}

function c0dx_ask_ai_settings(): array {
    $saved = get_option( 'c0dx_ask_ai_widgets' );
    if ( is_array( $saved ) ) {
        // Normalize earlier display-name keys in memory. Never rewrite saved questions.
        $legacy = array_flip( C0DX_ASK_AI_PROVIDER_KEYS );
        foreach ( $saved[1] as $i => $provider ) {
            $saved[1][ $i ][0] = $legacy[ $provider[0] ] ?? $provider[0];
        }
        return $saved;
    }
    return [
        [
            [
                'name' => __( 'Articles', 'ask-ai' ), 'key' => 'articles',
                'settings' => [ 0, 0, 0, 0, 0, 0, 16, 16 ],
                'questions' => [ [ __( 'Article summary', 'ask-ai' ), __( 'Summarize the article “[title]” at [url]', 'ask-ai' ) ] ],
            ],
            [
                'name' => __( 'Service', 'ask-ai' ), 'key' => 'services',
                'settings' => [ 0, 1, 1, 0, 1, 0, 16, 16 ],
                'questions' => [
                    [ __( 'What is included?', 'ask-ai' ), __( 'What does the service include according to [url]?', 'ask-ai' ) ],
                    [ __( 'What should I ask before ordering?', 'ask-ai' ), __( 'What should I ask the provider before ordering the service described at [url]?', 'ask-ai' ) ],
                ],
            ],
        ],
        [ [ 'chatgpt', true ], [ 'alice', true ] ],
    ];
}

function c0dx_ask_ai_validate( $data ): ?array {
    if ( ! is_array( $data ) || ! is_array( $data[0] ?? null ) || ! $data[0] ||
        ! is_array( $data[1] ?? null ) || count( $data[1] ) !== 2 ) {
        return null;
    }
    $providers = $keys = $rules = $widgets = [];
    foreach ( $data[1] as $p ) {
        if ( ! is_array( $p ) || ! is_string( $p[0] ?? null ) || ! isset( C0DX_ASK_AI_PROVIDER_KEYS[ $p[0] ] ) ||
            ! is_bool( $p[1] ?? null ) || isset( $providers[ $p[0] ] ) ) {
            return null;
        }
        $providers[ $p[0] ] = [ $p[0], $p[1] ];
    }
    foreach ( $data[0] as $g ) {
        $key = $g['key'] ?? '';
        $name = sanitize_text_field( $g['name'] ?? '' );
        $s = $g['settings'] ?? [];
        if ( ! $name || ! is_string( $key ) || ! preg_match( '/^[a-z0-9_-]+$/D', $key ) ||
            isset( $keys[ $key ] ) || ! is_array( $s ) || count( $s ) !== 8 ||
            empty( $g['questions'] ) || ! is_array( $g['questions'] ) ) {
            return null;
        }
        $keys[ $key ] = true;
        // Placement, names, horizontal questions, floating, post type, corner, X, Y.
        foreach ( [ 3, 1, 1, 1, 2, 3, 96, 96 ] as $i => $max ) {
            if ( ! is_int( $s[ $i ] ?? null ) || $s[ $i ] < 0 || $s[ $i ] > $max ) {
                return null;
            }
        }
        if ( in_array( $s[0], [ 1, 2 ], true ) ) {
            if ( isset( $rules[ $s[4] ] ) ) {
                return null;
            }
            $rules[ $s[4] ] = true;
        }
        $questions = [];
        foreach ( $g['questions'] as $pair ) {
            $label = sanitize_text_field( $pair[0] ?? '' );
            $text = sanitize_textarea_field( $pair[1] ?? '' );
            if ( ! $label || ! str_contains( $text, '[url]' ) ||
                preg_match( '/[\[\]]/', str_replace( [ '[url]', '[title]', '[site_name]', '[lang]' ], '', $text ) ) ) {
                return null;
            }
            $questions[] = [ $label, $text ];
        }
        $widgets[] = compact( 'key', 'name', 'questions' ) + [ 'settings' => $s ];
    }
    return [ $widgets, array_values( $providers ) ];
}
