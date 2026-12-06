# Tab Vault
 
Created by **Deepak Katiyar**
 
A Chrome/Edge extension that automatically saves the links of your open tabs into a side panel, so you never lose a page, even if you close a tab by mistake or the browser crashes.
 
## What it does
 
- Saves the title and link of every web page you keep open (after about 3 seconds, so quick redirects aren't saved).
- Saves all your currently open tabs when you install it and each time the browser starts.
- Shows everything in a side panel, grouped by day (Today, Yesterday, older dates).
- Marks links that are still open with a green dot, and lets you filter All / Open / Closed / Starred.
- Clicking a link that is already open jumps to that tab instead of opening a duplicate.
- Search by title or link, star important pages, copy or delete any link.
- Export to JSON or TXT, and import a JSON file to restore or merge.
- Pause auto-saving anytime with the switch at the top.
 
## Install
 
1. Unzip the extension so that you have a folder that directly contains `manifest.json`.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select that folder.
4. Click the Tab Vault icon in the toolbar to open the side panel. Pin the extension for quick access.
 
## How to use
 
| Action | How |
| --- | --- |
| Open the panel | Click the Tab Vault toolbar icon |
| Open or switch to a link | Click it in the list |
| Star / copy / delete | Hover a link and use the buttons on the right |
| Find a link | Type in the search box |
| See only lost links | Use the **Closed** filter |
| Stop saving for a while | Turn off the switch at the top |
| Back up your links | **Export JSON** (restore later with **Import**) |
 
## Privacy
 
Everything is stored locally in your browser (`chrome.storage.local`). The extension makes no network requests and sends nothing anywhere. Pages opened in incognito windows are never saved, and only `http` and `https` pages are saved (not `chrome://` pages).
 
## Notes
 
- Deleting a link that is still open in a tab will save it again the next time that tab loads.
- Page titles can change after loading; Tab Vault updates the title when it does.
 
## Files
 
- `manifest.json` - extension definition
- `background.js` - watches tabs and saves links
- `sidepanel.html / sidepanel.css / sidepanel.js` - the side panel
- `icons/` - extension icons
 
## Changelog
 
- **1.0.0** - Initial release.
 
## License
 
Released under the MIT License. See the `LICENSE` file for details.
 
## Credits
 
Made by Deepak Katiyar.
 
