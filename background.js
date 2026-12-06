/**
 * Tab Vault
 * Created by Deepak Katiyar
 *
 * Watches your tabs and saves every http/https page (title + URL) into
 * chrome.storage.local. Everything stays on your device.
 */

const SAVE_DELAY_MS = 3000; // a page must stay open this long before it is saved
const timers = new Map();
let queue = Promise.resolve();

// Serialize storage writes so two saves never overwrite each other
function enqueue(fn) {
  queue = queue.then(fn).catch((e) => console.error('[Tab Vault]', e));
  return queue;
}

function isSavable(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

async function isPaused() {
  const { settings = {} } = await chrome.storage.local.get('settings');
  return !!settings.paused;
}

function saveMany(tabs) {
  const usable = tabs.filter((t) => t && !t.incognito && isSavable(t.url));
  if (!usable.length) return Promise.resolve();
  return enqueue(async () => {
    if (await isPaused()) return;
    const { links = {} } = await chrome.storage.local.get('links');
    const now = Date.now();
    for (const tab of usable) {
      const ex = links[tab.url];
      const title = tab.title && tab.title !== tab.url ? tab.title : ex?.title || tab.url;
      links[tab.url] = {
        url: tab.url,
        title,
        savedAt: ex?.savedAt || now,
        lastSeen: now,
        starred: !!ex?.starred
      };
    }
    await chrome.storage.local.set({ links });
  });
}

function schedule(tabId) {
  clearTimeout(timers.get(tabId));
  timers.set(
    tabId,
    setTimeout(async () => {
      timers.delete(tabId);
      try {
        const tab = await chrome.tabs.get(tabId);
        await saveMany([tab]);
      } catch (e) {
        // tab was closed before the delay ended — nothing to save
      }
    }, SAVE_DELAY_MS)
  );
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if ((changeInfo.url || changeInfo.title || changeInfo.status === 'complete') && isSavable(tab.url)) {
    schedule(tabId);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  clearTimeout(timers.get(tabId));
  timers.delete(tabId);
});

async function snapshotAll() {
  const tabs = await chrome.tabs.query({});
  await saveMany(tabs);
}

chrome.runtime.onInstalled.addListener(snapshotAll);
chrome.runtime.onStartup.addListener(snapshotAll);

// Clicking the toolbar icon opens the side panel
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
