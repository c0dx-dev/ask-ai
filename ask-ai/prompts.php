<?php
defined( 'ABSPATH' ) || exit;

// lang remains reserved for templates saved before the insert picker.
const C0DX_ASK_AI_SYSTEM = [ 'url', 'title', 'site_name', 'site_url', 'domain', 'excerpt', 'lang' ];

// Compile only administrator-authored text. Page data is substituted once, after compilation.
function c0dx_ask_ai_expand( string $text, array $library, int $depth = 0 ): ?string {
    $parts = preg_split( '/(\[[a-z][a-z0-9_]*\])/', $text, -1, PREG_SPLIT_DELIM_CAPTURE );
    $result = '';
    foreach ( $parts as $i => $part ) {
        if ( $i % 2 ) {
            $key = substr( $part, 1, -1 );
            if ( ! in_array( $key, C0DX_ASK_AI_SYSTEM, true ) ) {
                if ( $depth >= 2 || ! isset( $library[ $key ] ) ) {
                    return null;
                }
                $part = c0dx_ask_ai_expand( $library[ $key ], $library, $depth + 1 );
                if ( null === $part ) {
                    return null;
                }
            }
        } elseif ( strpbrk( $part, '[]' ) !== false ) {
            return null;
        }
        $result .= $part;
        if ( strlen( $result ) > 65536 ) {
            return null;
        }
    }
    return $result;
}

function c0dx_ask_ai_inserts( $rows ): ?array {
    if ( ! is_array( $rows ) ) {
        return null;
    }
    $clean = $library = [];
    foreach ( $rows as $item ) {
        if ( ! is_array( $item ) || ! is_string( $item['key'] ?? null ) ||
            ! is_string( $item['name'] ?? null ) || ! is_string( $item['value'] ?? null ) ) {
            return null;
        }
        $key = $item['key'];
        $name = sanitize_text_field( $item['name'] );
        $value = sanitize_textarea_field( $item['value'] );
        if ( ! preg_match( '/^[a-z][a-z0-9_]{0,63}$/D', $key ) || isset( $library[ $key ] ) ||
            in_array( $key, C0DX_ASK_AI_SYSTEM, true ) || '' === $value || '' === $name ) {
            return null;
        }
        $library[ $key ] = $value;
        $clean[] = compact( 'key', 'name', 'value' );
    }
    foreach ( $library as $value ) {
        if ( null === c0dx_ask_ai_expand( $value, $library, 1 ) ) {
            return null;
        }
    }
    return $clean;
}

function c0dx_ask_ai_has_source( string $text ): bool {
    return str_contains( $text, '[url]' ) || str_contains( $text, '[excerpt]' ) ||
        ( str_contains( $text, '[title]' ) && ( str_contains( $text, '[domain]' ) || str_contains( $text, '[site_url]' ) ) );
}

function c0dx_ask_ai_prompt( string $text, array $library, ?array $context = null ): ?string {
    $expanded = c0dx_ask_ai_expand( $text, $library );
    if ( null === $expanded || ! c0dx_ask_ai_has_source( $expanded ) ) {
        return null;
    }
    if ( null === $context ) {
        return $expanded;
    }
    foreach ( C0DX_ASK_AI_SYSTEM as $key ) {
        $token = '[' . $key . ']';
        if ( str_contains( $expanded, $token ) && '' === trim( $context[ $token ] ?? '' ) ) {
            return null;
        }
    }
    return strtr( $expanded, $context );
}

// Split the visitor slot before expanding shared inserts or page fields. A pre-existing
// custom key named "question" keeps its meaning in all preset templates.
function c0dx_ask_ai_parts( string $text, array $library, ?array $context = null ): ?array {
    if ( 1 !== substr_count( $text, '[question]' ) ) {
        return null;
    }
    $parts = explode( '[question]', $text );
    $template = [];
    foreach ( $parts as $index => $part ) {
        $expanded = c0dx_ask_ai_expand( $part, $library );
        if ( null === $expanded ) {
            return null;
        }
        $template[] = $expanded;
        if ( null !== $context ) {
            foreach ( C0DX_ASK_AI_SYSTEM as $key ) {
                $token = '[' . $key . ']';
                if ( str_contains( $expanded, $token ) && '' === trim( $context[ $token ] ?? '' ) ) {
                    return null;
                }
            }
            $parts[ $index ] = strtr( $expanded, $context );
        }
    }
    return c0dx_ask_ai_has_source( implode( ' ', $template ) ) ? $parts : null;
}
