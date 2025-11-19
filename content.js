// content.js
console.log("Sound Downloader Content Script Loaded");

function scanForAudio() {
  const audioFiles = [];
  const pageTitle = document.title.trim();

  // Helper to get a clean name
  const getCleanName = (url, fallbackName) => {
    try {
      // 1. Try to get name from URL
      let name = url.split('/').pop().split('?')[0];
      if (name) {
        name = decodeURIComponent(name);
      }

      // 2. If name is generic or empty, use fallback or page title
      if (!name || name.length < 3 || name.startsWith('stream')) {
        name = fallbackName || pageTitle || 'audio_file';
      }

      return name;
    } catch (e) {
      return fallbackName || 'audio_file';
    }
  };

  // 1. Scan <audio> tags
  const audioTags = document.querySelectorAll('audio');
  audioTags.forEach(audio => {
    if (audio.src) {
      audioFiles.push({
        url: audio.src,
        type: 'audio-tag',
        name: getCleanName(audio.src, audio.title || audio.getAttribute('aria-label'))
      });
    }
    // Check for <source> children
    const sources = audio.querySelectorAll('source');
    sources.forEach(source => {
      if (source.src) {
        audioFiles.push({
          url: source.src,
          type: 'source-tag',
          name: getCleanName(source.src)
        });
      }
    });
  });

  // 2. Scan <a> links ending in audio extensions
  const links = document.querySelectorAll('a[href]');
  const audioExtensions = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'];

  links.forEach(link => {
    const href = link.href;
    const lowerHref = href.toLowerCase();
    if (audioExtensions.some(ext => lowerHref.endsWith(ext))) {
      // Use link text as name if available and reasonable length
      let linkText = link.innerText.trim();
      if (linkText.length > 50) linkText = null; // Too long, probably not a title

      audioFiles.push({
        url: href,
        type: 'link',
        name: getCleanName(href, linkText)
      });
    }
  });

  // Remove duplicates
  const uniqueFiles = Array.from(new Set(audioFiles.map(a => a.url)))
    .map(url => {
      return audioFiles.find(a => a.url === url);
    });

  return uniqueFiles;
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "scan_audio") {
    const files = scanForAudio();
    sendResponse({ files: files });
  }
});
