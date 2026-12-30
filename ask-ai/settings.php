<?php
defined( 'ABSPATH' ) || exit;

// Keep the original option format readable by installations rolling back the plugin.
const C0DX_ASK_AI_PROVIDER_KEYS = [ 'chatgpt' => 'ChatGPT', 'alice' => 'Алиса AI', 'grok' => 'Grok' ];

function c0dx_ask_ai_storage( array $settings ): array {
    foreach ( $settings[1] as $i => $provider ) {
        $settings[1][ $i ][0] = C0DX_ASK_AI_PROVIDER_KEYS[ $provider[0] ];
    }
    // Older builds read the third item as a string, never as a provider map.
    foreach ( $settings[0] as &$widget ) {
        foreach ( $widget['questions'] as &$question ) {
            if ( ! empty( $question[2] ) ) {
                $question[3] = $question[2];
                $alice = $question[3]['alice'] ?? null;
                $question[2] = ! empty( $alice['enabled'] ) ? $alice['text'] : $question[1];
            }
        }
        unset( $question );
    }
    unset( $widget );
    return $settings;
}

// Keep the internal ID stable for post overrides and existing embeds.
function c0dx_ask_ai_aliases( array $widgets ): array {
    $used = array_fill_keys( array_merge( [ 'articles', 'services' ], array_column( $widgets, 'key' ) ), true );
    foreach ( $widgets as &$widget ) {
        if ( isset( $widget['alias'] ) && ! isset( $used[ $widget['alias'] ] ) ) {
            $used[ $widget['alias'] ] = true;
        } else {
            unset( $widget['alias'] );
        }
    }
    unset( $widget );
    foreach ( $widgets as &$widget ) {
        if ( isset( $widget['alias'] ) || ! preg_match( '/^w-[a-f0-9]{12,}$/D', $widget['key'] ) ) {
            continue;
        }
        $map = array_combine(
            preg_split( '//u', 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя', -1, PREG_SPLIT_NO_EMPTY ),
            explode( ',', 'a,b,v,g,d,e,yo,zh,z,i,y,k,l,m,n,o,p,r,s,t,u,f,kh,ts,ch,sh,shch,,y,,e,yu,ya' )
        );
        $upper = preg_split( '//u', 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', -1, PREG_SPLIT_NO_EMPTY );
        $name = strtr( remove_accents( $widget['name'] ), $map + array_combine( $upper, array_values( $map ) ) );
        $slug = trim( substr( preg_replace( '/[^a-z0-9]+/', '-', strtolower( $name ) ), 0, 40 ), '-' );
        if ( '' === $slug || is_numeric( $slug ) ) {
            $slug = 'widget' . ( $slug ? '-' . $slug : '' );
        }
        $alias = $slug;
        for ( $i = 2; isset( $used[ $alias ] ); $i++ ) {
            $alias = $slug . '-' . $i;
        }
        $widget['alias'] = $alias;
        $used[ $alias ] = true;
    }
    unset( $widget );
    return $widgets;
}

function c0dx_ask_ai_settings(): array {
    $saved = get_option( 'c0dx_ask_ai_widgets' );
    if ( is_array( $saved ) ) {
        // Normalize earlier display-name keys in memory. Never rewrite saved questions.
        $legacy = array_flip( C0DX_ASK_AI_PROVIDER_KEYS );
        foreach ( $saved[1] as $i => $provider ) {
            $saved[1][ $i ][0] = $legacy[ $provider[0] ] ?? $provider[0];
        }
        // Never enable new providers on existing sites without consent.
        foreach ( array_diff( array_keys( C0DX_ASK_AI_PROVIDER_KEYS ), array_column( $saved[1], 0 ) ) as $id ) {
            $saved[1][] = [ $id, false ];
        }
        // Existing installations keep their previous visibility. New installs opt in.
        $saved[2] ??= true;
        $saved[3] ??= [];
        foreach ( $saved[0] as &$widget ) {
            foreach ( $widget['questions'] as &$question ) {
                if ( isset( $question[3] ) ) {
                    $question[2] = $question[3];
                    unset( $question[3] );
                } elseif ( isset( $question[2] ) && is_string( $question[2] ) ) {
                    if ( '' === $question[2] ) {
                        unset( $question[2] );
                    } else {
                        $question[2] = [ 'alice' => [ 'enabled' => true, 'text' => $question[2] ] ];
                    }
                }
            }
            unset( $question );
            $s = $widget['settings'];
            $widget['active'] ??= 3 !== $s[0];
            $widget['types'] ??= [ [ 'post', 'page', 'product' ][ $s[4] ] ];
            $widget['heading'] ??= '';
            if ( 3 === $s[0] ) {
                $widget['settings'][0] = 0;
            }
        }
        unset( $widget );
        $saved[0] = c0dx_ask_ai_aliases( $saved[0] );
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
        [ [ 'chatgpt', true ], [ 'alice', true ], [ 'grok', true ] ],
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
        ! is_array( $data[1] ?? null ) || count( $data[1] ) !== count( C0DX_ASK_AI_PROVIDER_KEYS ) ) {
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
    $previous = c0dx_ask_ai_settings()[0];
    $existing = array_column( $previous, 'types', 'key' );
    $aliases = array_column( $previous, 'alias', 'key' );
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
        if ( in_array( $key, $aliases, true ) ) {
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
            $variants = $pair[2] ?? [];
            if ( ! $label || null === c0dx_ask_ai_prompt( $text, $library ) || ! is_array( $variants ) ) {
                return null;
            }
            $overrides = [];
            foreach ( $variants as $id => $variant ) {
                if ( ! isset( $providers[ $id ] ) || ! is_array( $variant ) ||
                    ! is_bool( $variant['enabled'] ?? null ) || ! is_string( $variant['text'] ?? null ) ) {
                    return null;
                }
                $prompt = sanitize_textarea_field( $variant['text'] );
                if ( ! $variant['enabled'] && '' === $prompt ) {
                    continue;
                }
                if ( null === c0dx_ask_ai_prompt( $prompt, $library ) ) {
                    return null;
                }
                $overrides[ $id ] = [ 'enabled' => $variant['enabled'], 'text' => $prompt ];
            }
            $questions[] = $overrides ? [ $label, $text, $overrides ] : [ $label, $text ];
        }
        if ( isset( $g['design'] ) && ! c0dx_ask_ai_design_valid( $g['design'] ) ) {
            return null;
        }
        $extra = isset( $g['design'] ) ? [ 'design' => $g['design'] ] : [];
        if ( isset( $aliases[ $key ] ) ) {
            $extra['alias'] = $aliases[ $key ];
        }
        if ( isset( $g['input'] ) ) {
            $input = c0dx_ask_ai_input_settings( $g['input'], $library, count( $questions ) );
            if ( ! $input ) {
                return null;
            }
            $extra['input'] = $input;
        }
        $widgets[] = compact( 'key', 'name', 'questions', 'active', 'heading', 'types' ) + [ 'settings' => $s ] + $extra;
    }
    $result = [ c0dx_ask_ai_aliases( $widgets ), array_values( $providers ), $data[2], $inserts ];
    if ( isset( $data[4] ) ) {
        $design = $data[4];
        if ( ! is_array( $design ) || ! c0dx_ask_ai_design_valid( $design['common'] ?? null ) ||
            ! is_array( $design['styles'] ?? null ) || count( $design['styles'] ) > 100 ) {
            return null;
        }
        $styles = [];
        foreach ( $design['styles'] as $entry ) {
            if ( ! is_array( $entry ) || ! is_string( $entry['name'] ?? null ) ||
                ! c0dx_ask_ai_design_valid( $entry['values'] ?? null ) ) {
                return null;
            }
            $title = sanitize_text_field( $entry['name'] );
            if ( '' === $title || in_array( $title, array_column( $styles, 'name' ), true ) ) {
                return null;
            }
            $styles[] = [ 'name' => $title, 'values' => $entry['values'] ];
        }
        $result[] = [ 'common' => $design['common'], 'styles' => $styles ];
    }
    // Older versions have no uninstall preference. Only an explicit boolean can opt in.
    if ( array_key_exists( 5, $data ) ) {
        if ( ! isset( $data[4] ) || ! is_bool( $data[5] ) ) {
            return null;
        }
        $result[5] = $data[5];
    }
    return $result;
}

function c0dx_ask_ai_design_schema(): array {
    return [
        'style' => [ 'soft', 'outline', 'solid', 'ghost', 'brand' ],
        'layout' => [ 'inline', 'card', 'menu' ], 'theme' => [ 'light', 'dark' ],
        'heading' => [ 'left', 'top', 'right', 'bottom', 'hidden' ],
        'align' => [ 'start', 'center', 'end' ], 'font' => [ 'inherit', 'Arial', 'Georgia', 'monospace' ],
        'mobile' => [ 'same', 'inline', 'off' ],
        'colors' => true, 'stack' => true, 'end' => true, 'names' => true, 'order' => true,
        'hideNames' => true, 'hint' => true, 'sticky' => true,
        'hintText' => 'text', 'hintDetails' => 'text',
        'launcher' => [ 'text', 'circle' ], 'inputStyle' => [ 'standard', 'bar' ],
        'size' => [ 28, 72 ], 'radius' => [ 0, 50 ], 'icon' => [ 10, 36 ],
        'gap' => [ 0, 24 ], 'margin' => [ 0, 64 ], 'duration' => [ 0, 800 ],
        'shadow' => [ 0, 2 ], 'menuShadow' => [ 0, 2 ], 'layer' => [ 1, 99999 ],
        'menuRadius' => [ 0, 36 ], 'fontSize' => [ 11, 22 ],
    ] + array_fill_keys( [ 'bg','fg','border','hover','hoverText','label','inputBg','inputText','menuBg','menuText','menuBorder','focus' ], 'color' );
}

function c0dx_ask_ai_design_valid( $values ): bool {
    if ( ! is_array( $values ) ) {
        return false;
    }
    $schema = c0dx_ask_ai_design_schema();
    foreach ( $values as $key => $value ) {
        $rule = $schema[ $key ] ?? null;
        if ( true === $rule ) {
            $valid = is_bool( $value );
        } elseif ( 'text' === $rule ) {
            $valid = is_string( $value ) && strlen( $value ) <= 4 * ( 'hintText' === $key ? 300 : 1200 );
        } elseif ( 'color' === $rule ) {
            // Store only canonical HEX/HEXA stops. Never accept arbitrary CSS.
            $stop = '#[a-f0-9]{6}(?:[a-f0-9]{2})?';
            $valid = is_string( $value ) && (
                preg_match( '/^' . $stop . '$/iD', $value ) ||
                ( in_array( $key, [ 'bg', 'hover', 'inputBg', 'menuBg' ], true ) &&
                    preg_match( '/^linear-gradient\(([0-9]{1,3})deg,' . $stop . '(?:,' . $stop . '){1,2}\)$/iD', $value, $match ) &&
                    (int) $match[1] <= 360 )
            );
        } elseif ( is_array( $rule ) && is_int( $rule[0] ) ) {
            $valid = is_int( $value ) && $value >= $rule[0] && $value <= $rule[1];
        } else {
            $valid = is_array( $rule ) && in_array( $value, $rule, true );
        }
        if ( ! $valid ) {
            return false;
        }
    }
    return true;
}

function c0dx_ask_ai_input_settings( $input, array $library, int $count ): ?array {
    if ( ! is_array( $input ) || ! in_array( $input['mode'] ?? null, [ 'preset','own','both' ], true ) ||
        ! is_bool( $input['required'] ?? null ) || ! is_bool( $input['multi'] ?? null ) ||
        ! is_int( $input['limit'] ?? null ) || $input['limit'] < 1 || $input['limit'] > 2000 ||
        ! is_int( $input['fallback'] ?? null ) || $input['fallback'] < 0 || $input['fallback'] >= $count ||
        ! is_string( $input['placeholder'] ?? null ) || ! is_array( $input['templates'] ?? null ) ||
        ! isset( $input['templates']['default'] ) ) {
        return null;
    }
    $clean = array_intersect_key( $input, array_flip( [ 'mode','required','multi','limit','fallback' ] ) );
    $clean['placeholder'] = sanitize_text_field( $input['placeholder'] );
    foreach ( $input['templates'] as $id => $template ) {
        if ( ( 'default' !== $id && ! isset( C0DX_ASK_AI_PROVIDER_KEYS[ $id ] ) ) ||
            ! is_array( $template ) || ! is_string( $template['text'] ?? null ) ||
            ! is_bool( $template['enabled'] ?? null ) || ( 'default' === $id && ! $template['enabled'] ) ) {
            return null;
        }
        $text = sanitize_textarea_field( $template['text'] );
        if ( null === c0dx_ask_ai_parts( $text, $library ) ) {
            return null;
        }
        $clean['templates'][ $id ] = [ 'enabled' => $template['enabled'], 'text' => $text ];
    }
    return $clean;
}
