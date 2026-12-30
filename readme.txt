=== Castle Media Boxes ===
Contributors: castleplugins
Tags: gallery, grid, portfolio, masonry, lightbox
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 4.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Responsive grids and galleries of images and posts, with filters, load more and a lightbox. Light, accessible and free of jQuery.

== Description ==

Castle Media Boxes is the free edition of Media Boxes, the grid plugin by Castle Plugins.

Media Boxes shows your images and posts as a grid that looks good on every screen. Build it in a visual editor with a live preview, then add it to any page with the Media Boxes block, the Elementor widget or a shortcode.

**What you can make**

* A photo gallery from the media library, in the order you choose.
* A blog or portfolio grid from your posts, newest first or in any order, from the categories you pick.
* Masonry or grid layouts, with the columns adapting to the space the grid has.

**What visitors get**

* Category filter buttons, with each category's own color.
* A "Load more" button, so big grids open fast. Grids with hundreds of posts load the rest from your site as visitors ask for it.
* A built-in lightbox with captions, swipe, keyboard and zoom.
* Real buttons and links, keyboard access, screen reader announcements and the "reduce motion" setting respected.
* No jQuery, and nothing loads on pages without a grid.

**How you build it**

* Start from a template, then pick the layout, the card style and the hover effect from pictures drawn with your own photos.
* Click a card in the preview to edit it: its own title, text and link, and the image's alt text.
* Give a grid a class name, to style it from your theme or the Additional CSS of WordPress.
* Undo and redo every change.
* Export a grid to a file and import it on another site.
* Not sure where to start? Pick one of 10 ready-made examples (20 in Pro), see it working, and create it with the illustrations that come with the plugin.

**Works with AI assistants:** on WordPress 6.9 and later, Media Boxes registers abilities (list, read and create grids) that AI assistants connected to your site can use.

**Media Boxes Pro** adds the justified, mosaic and carousel layouts, WooCommerce products with prices, stars and add to cart, photo albums from folders you upload with FTP, filters by tags, product attributes or any taxonomy, search and sorting, alt text and captions written by AI (with the AI service you connect in WordPress 7.0), badges, more lightbox buttons, custom CSS per grid and saved card styles. Learn more at [castleplugins.com](https://castleplugins.com/media-boxes-wordpress/).

== Installation ==

1. Install and activate Castle Media Boxes from Plugins › Add New.
2. Open Media Boxes in the admin menu and press "Create grid".
3. Choose what the grid shows and a look, adjust it with the live preview, and save.
4. Add the Media Boxes block (or, in Elementor, the Media Boxes widget) to a page and choose your grid, or paste the shortcode the editor gives you.

== Frequently Asked Questions ==

= I use Media Boxes version 3. What happens to my grids? =

Nothing changes until you decide. Version 3 and this plugin can be active at the same time. In Media Boxes › Grids, "Bring your grids from Media Boxes version 3" imports them as new grids. When you turn version 3 off, its [media_boxes] shortcodes show the imported grids, so your pages need no changes.

= What are the example grids? =

In Media Boxes › Grids, "Start from an example" shows ready-made grids drawn with 24 illustrations that come with the plugin. Each one works in the preview before anything is added to your site. "Create this grid" copies the pictures it uses to your media library and opens it in the editor. "Remove examples" deletes the example grids and pictures and leaves your own content alone. The illustrations are made for Media Boxes and are under the same license as the plugin.

= Does it work with my theme? =

Yes. The grid takes your theme's fonts and adapts to the width of the place you put it, from a full-width page to a narrow sidebar.

= How do I give a category a color? =

Edit the category in Posts › Categories and choose a color. Grids show it on the category labels and filter buttons.

= Can I use it with Elementor? =

Yes. In Elementor, add the "Media Boxes" widget and choose one of your grids. You build and change the grid itself in Media Boxes, as for the block.

= Does it send my images to an AI service? =

Only when you ask for it, in Pro: "Write with AI" sends that image to the AI service you connected in Settings › Connectors (WordPress 7.0 and later), and the text it writes is saved to your media library. Media Boxes keeps no keys and calls no service of its own.

= Does it slow down my site? =

The scripts and styles load only on pages that show a grid. Images load lazily with the right size for each screen.

== Screenshots ==

1. A masonry grid with category filters, as visitors see it.
2. The editor: settings on the left, a live preview on the right.
3. Card styles, drawn with your own photos.
4. Your blog posts as cards, with a color for each category.
5. The built-in lightbox, with captions and thumbnails.
6. A dark grid, with the titles over the pictures.
7. Ready-made examples, working in the preview before anything is added to your site.
8. Click a picture to edit it: title, text, alt text and link.
9. The Media Boxes block in the block editor.

== Changelog ==

= 4.0.0 =
* A new plugin, written from the ground up: no jQuery, a visual editor with live preview, a block and an Elementor widget, filters with category colors, load more in parts for big grids, a built-in lightbox, alt text in the item editor, abilities for AI assistants, export and import, and an importer for Media Boxes version 3 grids.

== Source code ==

Every file of this plugin comes with its readable source, in the plugin itself.

* The admin panel (`build/admin.js`, `build/style-admin.css`) and the block (`build/block.js`, `build/block.css`) are built with [@wordpress/scripts](https://www.npmjs.com/package/@wordpress/scripts) from `admin/src/` and `blocks/grid/src/`. To build them again, run `npm install` and `npm run build` in the plugin folder (`package.json` is included).
* `engine/media-boxes.js` and `engine/media-boxes.css` are the readable files of the Media Boxes engine, the front-end library of this plugin, by the same author and under the same license, built without the parts this plugin does not use. `engine/media-boxes.min.js` and `engine/media-boxes.min.css` are the same files minified with esbuild; the site loads them unless `SCRIPT_DEBUG` is on.
* The PHP, `assets/front.js` and the CSS in `assets/` are not compiled.
