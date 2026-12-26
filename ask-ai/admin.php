<?php
defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', static function () {
    add_options_page( 'c0dx: Ask AI', 'c0dx: Ask AI', 'manage_options', 'ask-ai', 'c0dx_ask_ai_admin' );
} );

add_action( 'admin_enqueue_scripts', static function ( $hook ) {
    if ( 'settings_page_ask-ai' !== $hook ) {
        return;
    }
    foreach ( [ 'widget', 'admin' ] as $part ) {
        $id = 'c0dx-ask-ai-' . $part;
        $deps = 'admin' === $part ? [ 'c0dx-ask-ai-widget' ] : [];
        wp_enqueue_style( $id, plugins_url( $part . '.css', __FILE__ ), $deps, '0.1.0' );
        wp_enqueue_script( $id, plugins_url( $part . '.js', __FILE__ ), $deps, '0.1.0', true );
    }
} );

add_action( 'admin_post_c0dx_ask_ai_save', static function () {
    if ( ! current_user_can( 'manage_options' ) ) {
        wp_die( 'Недостаточно прав.' );
    }
    check_admin_referer( 'c0dx_ask_ai_save' );
    $raw = $_POST['widgets'] ?? '';
    $settings = is_string( $raw ) ? c0dx_ask_ai_validate( json_decode( wp_unslash( $raw ), true ) ) : null;
    if ( ! $settings ) {
        wp_die( 'Проверьте настройки виджетов. Изменения не сохранены.', '', [ 'back_link' => true ] );
    }
    update_option( 'c0dx_ask_ai_widgets', $settings, false );
    $saved = get_option( 'c0dx_ask_ai_widgets' ) === $settings;
    wp_safe_redirect( add_query_arg( [
        'page' => 'ask-ai', 'saved' => (int) $saved,
        'widget' => absint( $_POST['widget'] ?? 0 ),
    ], admin_url( 'options-general.php' ) ) );
    exit;
} );

function c0dx_ask_ai_admin(): void {
    if ( ! current_user_can( 'manage_options' ) ) {
        return;
    }
    if ( isset( $_GET['saved'] ) ) {
        if ( '1' === $_GET['saved'] ) {
            wp_admin_notice( 'Настройки сохранены.', [ 'type' => 'success' ] );
        } else {
            wp_admin_notice( 'Не удалось сохранить настройки.', [ 'type' => 'error' ] );
        }
    }
    ?>
    <form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" id="c0dx-ask-ai-save">
        <?php wp_nonce_field( 'c0dx_ask_ai_save' ); ?>
        <input type="hidden" name="action" value="c0dx_ask_ai_save">
        <input type="hidden" name="widget" value="<?php echo absint( $_GET['widget'] ?? 0 ); ?>">
        <input type="hidden" name="widgets" value="<?php echo esc_attr( wp_json_encode( c0dx_ask_ai_settings() ) ); ?>">
    </form>
    <div class="wrap c0dx-ask-ai-admin">
        <header><h1>c0dx: Ask AI</h1></header>
        <div class="c0dx-ask-ai-grid"><div>
        <article><h2>Сервисы для всего сайта</h2><div id="c0dx-ask-ai-services"></div></article>
        <article><nav><label>Виджет <select id="c0dx-ask-ai-choice"></select></label><button type="button" class="button" id="c0dx-ask-ai-new">Добавить виджет</button></nav>
        <label>Название в админке<input id="c0dx-ask-ai-name" type="text"></label>
        <p>Виджет объединяет вопросы, оформление и правила показа.</p>
        <section><label>Размещение<select><option>Вручную</option><option>Перед содержимым</option><option>После содержимого</option><option>Отключено</option></select></label>
        <label>Вид кнопок<select><option>Значок</option><option>Значок и название</option></select></label>
        <label>Вопросы<select><option>Списком</option><option>В строку</option></select></label></section>
        <section><label>Отображение<select><option>В потоке страницы</option><option>Плавающий блок</option></select></label>
        <label>Показывать на<select><option>Записях</option><option>Страницах</option><?php if ( post_type_exists( 'product' ) ) : ?><option>Товарах</option><?php else : ?><option disabled>Товары недоступны</option><?php endif; ?></select></label></section>
        <section id="c0dx-ask-ai-offset"><label>Угол экрана<select><option>Справа внизу</option><option>Слева внизу</option><option>Справа вверху</option><option>Слева вверху</option></select></label>
        <label>По горизонтали, px <input type="number" min="0" max="96"></label><label>По вертикали, px <input type="number" min="0" max="96"></label></section>
        <p id="c0dx-ask-ai-help"></p><div id="c0dx-ask-ai-snippets">Шорткод<code></code>PHP для шаблона темы<code></code></div>
        <h2>Готовые вопросы</h2>
        <div id="c0dx-ask-ai-items"></div><button type="button" class="button" id="c0dx-ask-ai-add">＋ Добавить вопрос</button>
        <p>Используйте только публичные данные. Внешний сервис может ошибаться. Проверяйте ответы перед публикацией.</p></article>
        <footer><section><button type="button" class="button button-primary">Сохранить изменения</button><button type="button" class="button">Отменить изменения</button></section><output role="status"></output></footer></div>
        <aside><article><h2>Предпросмотр виджета</h2><p>Условная страница. Нажатия не открывают чат.</p><div id="c0dx-ask-ai-screen"></div><p role="status" id="c0dx-ask-ai-result"></p>
        <details><summary>Как проверить размещение</summary><div>Сравните с опубликованной страницей. Проверьте узкий экран, меню, кнопки связи и баннер cookies. При конфликте выберите другое положение или ручную вставку.</div></details></article></aside></div>
        <?php C0DX_Ask_AI_Updater::render_status(); ?>
    </div>
    <?php
}
