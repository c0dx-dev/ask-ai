# c0dx: Ask AI

[Русская версия](README.ru.md)

Ask AI lets WordPress visitors choose a preset question or write their own about the current page and open it in an AI service of their choice.

[Releases](https://github.com/c0dx-dev/ask-ai/releases) · [Changelog](https://github.com/c0dx-dev/ask-ai/blob/main/CHANGELOG.md)

[Download ask-ai.zip](https://github.com/c0dx-dev/ask-ai/releases/latest/download/ask-ai.zip)

## How it works

An article widget can offer a summary. A service page can suggest what to ask before ordering. The site owner chooses which questions to show and whether to allow visitors to type their own. Each AI service can use a separate prompt.

With a single preset question and no text field, selecting a service opens the chat immediately. With several questions, visitors choose a service first, then a question. If only one service is enabled, the widget shows all question choices immediately.

## Features

- The plugin supports [ChatGPT](https://chatgpt.com/), [Alice AI](https://alice.yandex.ru/) and [Grok](https://grok.com/). The administrator selects the services and sets their order across the site. No API key is required.
- Each widget has its own questions, layout and placement. Service buttons can show icons alone or icons with names. Questions can appear in a list or a row.
- The settings page includes a local preview. Selecting a question in the preview does not open a chat or send a request.
- Use the **Appearance builder** to choose a light or dark style, customize the floating button and save styles for other widgets.
- In **Advanced appearance**, click a swatch or enter HEX, RGB or RGBA. Adjust opacity for any color or use a two- or three-color gradient for buttons, hover states, the question field and the menu background.
- Customize the notice below the buttons and the explanation behind the ⓘ icon for the whole site or a single widget. Hiding the notice leaves the privacy warning visible for visitor questions.

## System requirements

Ask AI requires WordPress 6.8 or later and PHP 8.0 or later. The widget uses JavaScript and relies on the theme calling `wp_footer()`.

## Installation and setup

The installation package is `ask-ai.zip`. GitHub’s automatically generated source archives do not have the WordPress plugin package layout.

1. In WordPress, go to **Plugins → Add Plugin → Upload Plugin**, select `ask-ai.zip`, install it and activate the plugin.
2. Open **Ask AI** in the WordPress sidebar. Enable at least one service and set the button order.
3. Choose a widget or click **Add widget**. Configure the questions and preview the layout.
4. Turn on **Show widgets on the site** and click **Save settings**. Placement is manual by default. Insert a shortcode in a public post or page and check the result as a visitor.

The interface and examples use Russian for sites set to Russian, Belarusian or Kazakh, and English otherwise. Changing the site language preserves saved questions.

Open **Description and examples** for setup instructions, placeholder examples and help with missing widgets or empty chats.

| Default widget | Visitor action | Shortcode |
|---|---|---|
| Articles | Request an article summary | `[c0dx_ask_ai group="articles"]` |
| Service | Ask what the service includes or what to clarify before ordering | `[c0dx_ask_ai group="services"]` |

## Question templates

The widget shows a short label for each question. The plugin uses the template to build the full prompt, which visitors can see when they open the chat.

Edit a widget, expand a question and click **Article**, **Service** or **Product** above the prompt field. Choose a template by content regardless of the WordPress post type. For example, use **Article** for a blog post published as a page. Review the text, confirm replacement, edit as needed and save. Updating the plugin does not replace saved prompts.

To change the prompt for one service, select it under **Service-specific prompts**. Clear the checkbox to use the main prompt again.

Include one of the following in each template.

- `[url]` supplies the page link.
- `[excerpt]` supplies the excerpt written by the author.
- `[title]` together with `[domain]` or `[site_url]` lets you ask the AI service to find the content by title on the specified site. The plugin inserts the values into the prompt. Search results depend on the service.

For visitor input, include `[question]` exactly once. If a required value is missing, the widget hides the affected option for that service.

| Placeholder | Value |
|---|---|
| `[url]` | Page permalink |
| `[title]` | Page title |
| `[site_name]` | Site name |
| `[site_url]` | Site address |
| `[domain]` | Site domain |
| `[excerpt]` | Manually written excerpt |
| `[question]` | Text the visitor types in the widget |
| `[lang]` | Site language code (legacy templates) |

For example, the following template asks for a short summary.

```text
Summarize the article “[title]” in three points using [url]
```

Example of a service-specific prompt without a direct article link.

```text
Find the article “[title]” on [domain]. Summarize only that article. If the full text is unavailable, say so.
```

A long link warning does not prevent saving. The estimate includes URL encoding and changes once page values replace the placeholders. Test the link on your site and shorten the prompt if part of it is lost.

## Placement

**Manual placement.** Use the widget’s shortcode or call the following function in a theme template before `wp_footer()`. Keep automatic placement off when using PHP for the same widget.

```php
<?php
if ( function_exists( 'c0dx_ask_ai_render' ) ) {
    echo c0dx_ask_ai_render( 'articles' );
}
?>
```

**Automatic placement.** The plugin can insert one widget per content type on public content types, including posts, pages and products. For an inline widget, the theme’s use of the WordPress `the_content` filter determines where “before” and “after” appear. If the widget is missing or appears in the wrong place, use manual placement.

**Floating widget.** Choose a corner of the screen and set the horizontal and vertical offsets. Check that the widget leaves menus and other controls accessible on mobile devices.

An Ask AI shortcode in the post content disables automatic placement on that page. A widget with the same key appears only once per page.

## Privacy and limitations

When a visitor opens a chat, the URL contains the prompt, including any visitor input and page data used by the template. The URL may remain in browser history. Avoid personal or confidential information. Ask AI does not store conversations or read other forms.

Use only public data. The plugin skips unpublished and password-protected content, previews and the standard WooCommerce cart, checkout and account pages. If another plugin restricts access to published content, make sure the widget does not appear on those pages.

Ask AI passes the prompt to the selected service. The plugin does not provide AI access or receive the answer. Each service sets its own sign-in requirements, limits and subscription terms. Grok may ask visitors to confirm the message and sign in.

Even if the link opens in a browser, a service may see only a preview, miss specifications in a tab or refer to other sources, including competitors’ websites. Check each service’s answers against several pages on your site.

## Updates

The WordPress server checks [GitHub Releases](https://github.com/c0dx-dev/ask-ai/releases) for updates. The stable channel is selected by default. The updater checks the version, compatibility, package URL and SHA-256 checksum during the WordPress update process.

When you upgrade from 0.2.0 with saved settings, Grok starts disabled. Select it in the services list and save to show it to visitors.

## Uninstalling

Deactivation preserves settings. To erase plugin data, enable the option under **Plugin removal** and save before uninstalling. This option is off by default. Remove any shortcodes from your content manually.

## Feedback

Use [GitHub Issues](https://github.com/c0dx-dev/ask-ai/issues) for bug reports and suggestions. For suspected vulnerabilities, follow the [security policy](https://github.com/c0dx-dev/ask-ai/security/policy).

## License

Ask AI is licensed under [GPL-3.0-only](https://github.com/c0dx-dev/ask-ai/blob/main/LICENSE) and is provided without warranty to the extent permitted by law. The updater includes MIT-licensed code adapted from TGNotify. See [THIRD-PARTY.txt](https://github.com/c0dx-dev/ask-ai/blob/main/ask-ai/THIRD-PARTY.txt).
