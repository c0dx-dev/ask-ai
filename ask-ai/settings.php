<?php
defined( 'ABSPATH' ) || exit;

function c0dx_ask_ai_settings(): array {
    return get_option( 'c0dx_ask_ai_widgets', [
        [
            [
                'name' => 'Статьи', 'key' => 'articles',
                'settings' => [ 0, 0, 0, 0, 0, 0, 16, 16 ],
                'questions' => [ [ 'Кратко о статье', 'Кратко перескажи статью «[title]» по ссылке [url]' ] ],
            ],
            [
                'name' => 'Услуга', 'key' => 'services',
                'settings' => [ 0, 1, 1, 0, 1, 0, 16, 16 ],
                'questions' => [
                    [ 'Что входит в услугу?', 'Что входит в услугу по описанию на странице [url]?' ],
                    [ 'Что уточнить до заказа?', 'Что стоит уточнить у исполнителя до заказа услуги [url]?' ],
                ],
            ],
        ],
        [ [ 'ChatGPT', true ], [ 'Алиса AI', true ] ],
    ] );
}

function c0dx_ask_ai_validate( $data ): ?array {
    if ( ! is_array( $data ) || ! is_array( $data[0] ?? null ) || ! $data[0] ||
        ! is_array( $data[1] ?? null ) || count( $data[1] ) !== 2 ) {
        return null;
    }
    $providers = $keys = $rules = $widgets = [];
    foreach ( $data[1] as $p ) {
        if ( ! is_array( $p ) || ! in_array( $p[0] ?? '', [ 'ChatGPT', 'Алиса AI' ], true ) ||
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
