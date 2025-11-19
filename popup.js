document.addEventListener('DOMContentLoaded', () => {
    const scanBtn = document.getElementById('scan-btn');
    const downloadBtn = document.getElementById('download-btn');
    const selectAllCheckbox = document.getElementById('select-all');
    const fileList = document.getElementById('file-list');
    const statusCount = document.getElementById('status-count');

    let foundFiles = [];

    // Initialize
    scanPage();

    scanBtn.addEventListener('click', scanPage);

    selectAllCheckbox.addEventListener('change', (e) => {
        const checkboxes = document.querySelectorAll('.file-checkbox');
        checkboxes.forEach(cb => cb.checked = e.target.checked);
        updateDownloadButton();
    });

    downloadBtn.addEventListener('click', downloadSelected);

    function scanPage() {
        fileList.innerHTML = '<li class="empty-state">Scanning...</li>';
        downloadBtn.disabled = true;
        statusCount.textContent = 'Scanning...';

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs[0].id) return;

            // Inject script if not already there (or just send message if it is)
            // For simplicity in V3, we can use scripting.executeScript to ensure it's there
            chrome.scripting.executeScript({
                target: { tabId: tabs[0].id },
                files: ['content.js']
            }, () => {
                // After injection, ask for data
                chrome.tabs.sendMessage(tabs[0].id, { action: "scan_audio" }, (response) => {
                    if (chrome.runtime.lastError) {
                        fileList.innerHTML = '<li class="empty-state">Error scanning page. Try refreshing.</li>';
                        console.error(chrome.runtime.lastError);
                        return;
                    }

                    if (response && response.files) {
                        foundFiles = response.files;
                        renderFiles(foundFiles);
                    } else {
                        renderFiles([]);
                    }
                });
            });
        });
    }

    function renderFiles(files) {
        fileList.innerHTML = '';
        statusCount.textContent = `${files.length} files found`;

        if (files.length === 0) {
            fileList.innerHTML = '<li class="empty-state">No audio files found.</li>';
            downloadBtn.disabled = true;
            return;
        }

        files.forEach((file, index) => {
            const li = document.createElement('li');
            li.className = 'file-item';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'file-checkbox';
            checkbox.dataset.url = file.url;
            checkbox.dataset.filename = file.name;
            checkbox.id = `file-${index}`;
            checkbox.addEventListener('change', updateDownloadButton);

            const info = document.createElement('div');
            info.className = 'file-info';

            const name = document.createElement('label');
            name.className = 'file-name';
            name.htmlFor = `file-${index}`;
            name.textContent = file.name;
            name.title = file.name;

            const url = document.createElement('span');
            url.className = 'file-url';
            url.textContent = file.url;
            url.title = file.url;

            info.appendChild(name);
            info.appendChild(url);

            li.appendChild(checkbox);
            li.appendChild(info);
            fileList.appendChild(li);
        });
    }

    function updateDownloadButton() {
        const selected = document.querySelectorAll('.file-checkbox:checked');
        downloadBtn.disabled = selected.length === 0;
        downloadBtn.textContent = selected.length > 0 ? `Download (${selected.length})` : 'Download Selected';
    }

    function downloadSelected() {
        const selected = document.querySelectorAll('.file-checkbox:checked');
        selected.forEach(cb => {
            const url = cb.dataset.url;
            let filename = cb.dataset.filename;

            // Sanitize but allow spaces
            // Remove characters that are invalid in file systems
            filename = filename.replace(/[<>:"/\\|?*]/g, '_');

            // Ensure it has an extension
            if (!filename.match(/\.(mp3|wav|ogg|m4a|aac|flac)$/i)) {
                const ext = url.split('.').pop().split('?')[0];
                if (ext && ext.length < 5 && ext.match(/^[a-z0-9]+$/i)) {
                    filename += `.${ext}`;
                } else {
                    filename += '.mp3';
                }
            }

            chrome.downloads.download({
                url: url,
                filename: `sound-downloader/${filename}`,
                conflictAction: 'uniquify'
            });
        });
    }
});
