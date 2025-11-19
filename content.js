// content.js
console.log("Sound Downloader Content Script Loaded");

function scanForAudio() {
  const audioFiles = [];
  
  // 1. Scan <audio> tags
  const audioTags = document.querySelectorAll('audio');
  audioTags.forEach(audio => {
    if (audio.src) {
      audioFiles.push({
        url: audio.src,
        type: 'audio-tag',
        name: audio.src.split('/').pop().split('?')[0] || 'audio_file'
      });
    }
    // Check for <source> children
    const sources = audio.querySelectorAll('source');
    sources.forEach(source => {
      if (source.src) {
        audioFiles.push({
          url: source.src,
          type: 'source-tag',
          name: source.src.split('/').pop().split('?')[0] || 'audio_file'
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
      audioFiles.push({
        url: href,
        type: 'link',
        name: link.innerText.trim() || href.split('/').pop().split('?')[0] || 'audio_link'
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
