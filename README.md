# c0dx: Ask AI

[Русская версия](README.ru.md)

A WordPress plugin that lets visitors send a preset question about the current page to an AI service of their choice.

[Releases](https://github.com/c0dx-dev/ask-ai/releases) · [Changelog](https://github.com/c0dx-dev/ask-ai/blob/main/CHANGELOG.md)

**This plugin is in development.** No stable release has been published.

## How it works

The site administrator prepares questions for different types of content. For example, readers can request a summary of an article or ask what a service includes. The widget adds the page link to the question and opens the conversation in the selected service.

With one question, selecting a service opens the chat immediately. With several questions, visitors choose a service first, then a question. If only one service is enabled, the widget shows all question choices immediately.

## Features

- The plugin supports [ChatGPT](https://chatgpt.com/) and [Alice AI](https://alice.yandex.ru/). The administrator selects the services and sets their order across the site. No API key is required.
- Each widget has its own questions, layout and placement. Service buttons can show icons alone or icons with names. Questions can appear in a list or a row.
- The settings page includes a local preview. Selecting a question in the preview does not open a chat or send a request.

## System requirements

Ask AI requires WordPress 6.8 or later and PHP 8.0 or later. The widget uses JavaScript and relies on the theme calling `wp_footer()`.

## Installation and setup

The installation package is `ask-ai.zip`. GitHub’s automatically generated source archives do not have the WordPress plugin package layout.

1. In WordPress, go to **Plugins → Add Plugin → Upload Plugin**, select `ask-ai.zip`, install it and activate the plugin.
2. Open **Settings → c0dx: Ask AI**. Enable at least one service and set the order of the buttons.
3. Choose a widget or select **Добавить виджет** (Add widget). Set up the questions and preview the layout.
4. Select **Сохранить изменения** (Save changes). Placement is manual by default. Insert the shortcode in a public post or page and check it as a visitor.

The widget editor and default questions are in Russian. The administrator can change the question labels and prompt templates.

| Default widget | Visitor action | Shortcode |
|---|---|---|
| Статьи (Articles) | Request an article summary | `[c0dx_ask_ai group="articles"]` |
| Услуга (Service) | Ask what the service includes or what to clarify before ordering | `[c0dx_ask_ai group="services"]` |

## Question templates

The widget shows a short label for each question. The plugin uses the template to build the full prompt, which visitors can see when they open the chat.

| Placeholder | Value |
|---|---|
| `[url]` | Page permalink. Required in every template. |
| `[title]` | Page title |
| `[site_name]` | Site name |
| `[lang]` | Site language code |

For example, the following template asks for a short summary.

```text
Summarize the article “[title]” in three points using [url]
```

## Placement

**Manual placement.** Use the widget’s shortcode or call the following function in a theme template before `wp_footer()`. Keep automatic placement off when using PHP for the same widget.

```php
<?php
if ( function_exists( 'c0dx_ask_ai_render' ) ) {
    echo c0dx_ask_ai_render( 'articles' );
}
?>
```

**Automatic placement.** The plugin can insert one widget per content type on posts, pages or products. For an inline widget, the theme’s use of the WordPress `the_content` filter determines where “before” and “after” appear. If the widget is missing or appears in the wrong place, use manual placement.

**Floating widget.** Choose a corner of the screen and set the horizontal and vertical offsets. Check that the widget leaves menus and other controls accessible on mobile devices.

An Ask AI shortcode in the post content disables automatic placement on that page. A widget with the same key appears only once per page.

## Privacy and limitations

The widget contacts the selected AI service only when the visitor opens the chat. The destination URL contains the prompt, the page permalink and any other substituted values. These may appear in browser history. The widget does not read form fields, send the full article or store conversations.

Use only public data. The plugin skips unpublished and password-protected content, previews and the standard WooCommerce cart, checkout and account pages. If another plugin restricts access to published content, make sure the widget does not appear on those pages.

An AI service may submit the prompt immediately or require sign-in. Its answer may contain errors, omit details or link to other sources, including competitors’ websites. Check each service’s answers against the original pages before adding the widget to the site and after significant changes.

## Updates

The WordPress server checks [GitHub Releases](https://github.com/c0dx-dev/ask-ai/releases) for updates. The stable channel is selected by default. The updater checks the version, compatibility, package URL and SHA-256 checksum during the WordPress update process.

## Feedback

Use [GitHub Issues](https://github.com/c0dx-dev/ask-ai/issues) for bug reports and suggestions. For suspected vulnerabilities, follow the [security policy](https://github.com/c0dx-dev/ask-ai/security/policy).

## License

Ask AI is licensed under [GPL-3.0-only](https://github.com/c0dx-dev/ask-ai/blob/main/LICENSE) and is provided without warranty to the extent permitted by law. The updater includes MIT-licensed code adapted from TGNotify. See [THIRD-PARTY.txt](https://github.com/c0dx-dev/ask-ai/blob/main/ask-ai/THIRD-PARTY.txt).
