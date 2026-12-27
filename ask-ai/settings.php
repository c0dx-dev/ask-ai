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
        // Existing installations keep their previous visibility. New installs opt in.
        $saved[2] ??= true;
        $saved[3] ??= [];
        foreach ( $saved[0] as &$widget ) {
            $s = $widget['settings'];
            $widget['active'] ??= 3 !== $s[0];
            $widget['types'] ??= [ [ 'post', 'page', 'product' ][ $s[4] ] ];
            $widget['heading'] ??= '';
            if ( 3 === $s[0] ) {
                $widget['settings'][0] = 0;
            }
        }
        unset( $widget );
        return $saved;
    }
    return c0dx_ask_ai_defaults();
}

function c0dx_ask_ai_defaults(): array {
    return [
        [
            [
                'name' => __( 'Articles', 'ask-ai' ), 'key' => 'articles',
                'active' => true, 'types' => [ 'post' ], 'heading' => '',
                'settings' => [ 0, 0, 0, 0, 0, 0, 16, 16 ],
                'questions' => [ [ __( 'Article summary', 'ask-ai' ), __( 'Summarize the article “[title]” at [url]', 'ask-ai' ) ] ],
            ],
            [
                'name' => __( 'Service', 'ask-ai' ), 'key' => 'services',
                'active' => true, 'types' => [ 'page' ], 'heading' => '',
                'settings' => [ 0, 1, 1, 0, 1, 0, 16, 16 ],
                'questions' => [
                    [ __( 'What is included?', 'ask-ai' ), __( 'What does the service include according to [url]?', 'ask-ai' ) ],
                    [ __( 'What should I ask before ordering?', 'ask-ai' ), __( 'What should I ask the provider before ordering the service described at [url]?', 'ask-ai' ) ],
                ],
            ],
        ],
        [ [ 'chatgpt', true ], [ 'alice', true ] ],
        false,
        [],
    ];
}

function c0dx_ask_ai_types(): array {
    $types = [];
    foreach ( get_post_types( [], 'objects' ) as $type ) {
        if ( 'attachment' !== $type->name && $type->public && is_post_type_viewable( $type ) ) {
            $types[ $type->name ] = $type->labels->name;
        }
    }
    return $types;
}

function c0dx_ask_ai_validate( $data ): ?array {
    if ( ! is_array( $data ) || ! is_array( $data[0] ?? null ) || ! is_bool( $data[2] ?? null ) ||
        ! is_array( $data[1] ?? null ) || count( $data[1] ) !== 2 ) {
        return null;
    }
    $inserts = c0dx_ask_ai_inserts( $data[3] ?? [] );
    if ( null === $inserts ) {
        return null;
    }
    $library = array_column( $inserts, 'value', 'key' );
    $providers = $keys = $rules = $widgets = [];
    foreach ( $data[1] as $p ) {
        if ( ! is_array( $p ) || ! is_string( $p[0] ?? null ) || ! isset( C0DX_ASK_AI_PROVIDER_KEYS[ $p[0] ] ) ||
            ! is_bool( $p[1] ?? null ) || isset( $providers[ $p[0] ] ) ) {
            return null;
        }
        $providers[ $p[0] ] = [ $p[0], $p[1] ];
    }
    if ( $data[2] && ! array_filter( array_column( $providers, 1 ) ) ) {
        return null;
    }
    $available = c0dx_ask_ai_types();
    // A provider of custom post types may be temporarily inactive.
    $existing = array_column( c0dx_ask_ai_settings()[0], 'types', 'key' );
    $names = [];
    foreach ( $data[0] as $g ) {
        if ( ! is_array( $g ) || ! is_string( $g['name'] ?? null ) ||
            ! is_string( $g['heading'] ?? null ) || ! is_bool( $g['active'] ?? null ) ||
            ! is_array( $g['types'] ?? null ) ) {
            return null;
        }
        $heading = sanitize_text_field( $g['heading'] );
        $active = $g['active'];
        $key = $g['key'] ?? '';
        $name = sanitize_text_field( $g['name'] ?? '' );
        $s = $g['settings'] ?? [];
        if ( ! $name || ! is_string( $key ) || ! preg_match( '/^[a-z0-9_-]+$/D', $key ) ||
            isset( $keys[ $key ] ) || ! is_array( $s ) || count( $s ) !== 8 ||
            empty( $g['questions'] ) || ! is_array( $g['questions'] ) ) {
            return null;
        }
        $keys[ $key ] = true;
        if ( isset( $names[ strtolower( $name ) ] ) ) {
            return null;
        }
        $names[ strtolower( $name ) ] = true;
        // Placement, names, horizontal questions, floating, post type, corner, X, Y.
        foreach ( [ 2, 1, 1, 1, 2, 3, 96, 96 ] as $i => $max ) {
            if ( ! is_int( $s[ $i ] ?? null ) || $s[ $i ] < 0 || $s[ $i ] > $max ) {
                return null;
            }
        }
        $types = [];
        foreach ( $g['types'] as $type ) {
            if ( ! is_string( $type ) || ! preg_match( '/^[a-z0-9_-]{1,20}$/D', $type ) ||
                ( ! isset( $available[ $type ] ) && ! in_array( $type, $existing[ $key ] ?? [], true ) ) ||
                in_array( $type, $types, true ) ) {
                return null;
            }
            if ( $active && $s[0] ) {
                if ( isset( $rules[ $type ] ) ) {
                    return null;
                }
                $rules[ $type ] = true;
            }
            $types[] = $type;
        }
        if ( $s[0] && ! $types ) {
            return null;
        }
        $questions = [];
        foreach ( $g['questions'] as $pair ) {
            if ( ! is_array( $pair ) || ! is_string( $pair[0] ?? null ) || ! is_string( $pair[1] ?? null ) ) {
                return null;
            }
            $label = sanitize_text_field( $pair[0] ?? '' );
            $text = sanitize_textarea_field( $pair[1] ?? '' );
            if ( ! $label || null === c0dx_ask_ai_prompt( $text, $library ) || ! is_string( $pair[2] ?? '' ) ) {
                return null;
            }
            $alice = sanitize_textarea_field( $pair[2] ?? '' );
            if ( '' !== $alice && null === c0dx_ask_ai_prompt( $alice, $library ) ) {
                return null;
            }
            $questions[] = '' === $alice ? [ $label, $text ] : [ $label, $text, $alice ];
        }
        $widgets[] = compact( 'key', 'name', 'questions', 'active', 'heading', 'types' ) + [ 'settings' => $s ];
    }
    return [ $widgets, array_values( $providers ), $data[2], $inserts ];
}
