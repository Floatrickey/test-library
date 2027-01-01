const STORAGE_KEY = 'perpustakaan.libraryku';
const libraryku = [];

class buku {
    constructor(judul, author, tahun, halaman, sudahDibaca = false) {
        this.id = self.crypto.randomUUID();
        this.title = judul;
        this.author = author;
        this.year = tahun;
        this.pages = halaman;
        this.isRead = Boolean(sudahDibaca);
    }

    toggleDibaca() {
        this.isRead = !this.isRead;
    }
}

function simpanKeStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(libraryku));
    } catch {
        // Abaikan jika localStorage penuh atau tidak dapat diakses
    }
}

function muatDariStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;

        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return;

        libraryku.length = 0;
        for (const item of data) {
            if (!item || typeof item !== 'object') continue;
            const title = String(item.title ?? '').trim();
            const author = String(item.author ?? '').trim();
            if (!title || !author) continue;

            const book = new buku(
                title,
                author,
                Number(item.year),
                Number(item.pages),
                item.isRead,
            );
            if (typeof item.id === 'string' && item.id) {
                book.id = item.id;
            }
            libraryku.push(book);
        }
    } catch {
        // Abaikan jika data localStorage rusak atau tidak dapat diakses
    }
}

function umumkanStatus(pesan) {
    setTimeout(() => {
        if (typeof document.ariaNotify === 'function') {
            document.ariaNotify(pesan);
            return;
        }
        const statusEl = document.getElementById('status-pesan');
        if (!statusEl) return;
        statusEl.textContent = '';
        requestAnimationFrame(() => {
            statusEl.textContent = pesan;
        });
    }, 150);
}

const bookList = document.querySelector('.book-list');
const btnAdd = document.querySelector('.btn-add');
const dialog = document.getElementById('modal-tambah-buku');
const form = document.getElementById('form-tambah-buku');
const judulInput = document.getElementById('judul');
const authorInput = document.getElementById('author');
const dialogHapus = document.getElementById('modal-hapus-buku');
const pesanHapus = document.getElementById('modal-hapus-buku-pesan');
const toastEl = document.getElementById('toast-notifikasi');
const toastPesanEl = document.getElementById('toast-pesan');

let idBukuAkanDihapus = null;
let fokusSebelumToast = null;
let perluPulihkanFokusToast = false;

function tampilkanToast(pesan) {
    umumkanStatus(pesan);

    if (!toastEl || !toastPesanEl) return;
    toastPesanEl.textContent = pesan;

    if (typeof toastEl.showPopover === 'function') {
        if (!toastEl.matches(':popover-open')) {
            toastEl.showPopover();
        }
    }
}

function buatCardBuku(item) {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.id = item.id;
    card.dataset.read = String(item.isRead);

    const judul = document.createElement('h2');
    judul.className = 'judul-buku';
    judul.textContent = item.title;

    const detail = document.createElement('div');

    const author = document.createElement('p');
    author.className = 'author';
    author.textContent = `Author: ${item.author}`;

    const tahun = document.createElement('p');
    tahun.className = 'tahun';
    tahun.textContent = `Tahun: ${item.year}`;

    const halaman = document.createElement('p');
    halaman.className = 'halaman';
    halaman.textContent = `Halaman: ${item.pages}`;

    const status = document.createElement('p');
    status.className = 'status';
    status.textContent = `Status: ${item.isRead ? 'Sudah dibaca' : 'Belum dibaca'}`;

    detail.append(author, tahun, halaman, status);

    const footer = document.createElement('footer');

    const btnRead = document.createElement('button');
    btnRead.type = 'button';
    btnRead.className = 'btn btn-read';
    btnRead.dataset.action = 'toggle-read';
    btnRead.setAttribute('aria-pressed', String(item.isRead));
    btnRead.setAttribute('aria-label', `Sudah Dibaca: ${item.title}`);
    btnRead.textContent = 'Sudah Dibaca';

    const btnRemove = document.createElement('button');
    btnRemove.type = 'button';
    btnRemove.className = 'btn btn-remove';
    btnRemove.dataset.action = 'remove';
    btnRemove.setAttribute('aria-label', `Hapus Buku: ${item.title}`);
    btnRemove.textContent = 'Hapus Buku';

    footer.append(btnRead, btnRemove);
    card.append(judul, detail, footer);

    return card;
}

function tampilkanBuku() {
    if (!bookList) return;

    if (libraryku.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = 'Belum ada buku. Klik "Tambah Buku" untuk menambahkan.';
        bookList.replaceChildren(empty);
        return;
    }

    const cards = libraryku.map(buatCardBuku);
    bookList.replaceChildren(...cards);
}

function tambahBuku(judul, author, tahun, halaman, sudahDibaca = false) {
    const newBook = new buku(
        String(judul).trim(),
        String(author).trim(),
        Number(tahun),
        Number(halaman),
        sudahDibaca,
    );
    libraryku.push(newBook);
    simpanKeStorage();
    tampilkanBuku();
    umumkanStatus(`Buku "${newBook.title}" ditambahkan.`);
    return newBook;
}

function ubahStatusBaca(id) {
    const target = libraryku.find((item) => item.id === id);
    if (!target) return null;

    target.toggleDibaca();
    simpanKeStorage();
    tampilkanBuku();
    umumkanStatus(
        `Status buku "${target.title}" diubah menjadi ${target.isRead ? 'sudah dibaca' : 'belum dibaca'}.`,
    );
    return target;
}

function hapusBuku(id) {
    const index = libraryku.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const [removed] = libraryku.splice(index, 1);
    simpanKeStorage();
    tampilkanBuku();
    tampilkanToast(`Buku "${removed.title}" sudah terhapus.`);
    return { removed, index };
}

function mintaKonfirmasiHapus(id) {
    const target = libraryku.find((item) => item.id === id);
    if (!target) return;

    if (!dialogHapus || !pesanHapus) {
        hapusBuku(id);
        return;
    }

    idBukuAkanDihapus = id;
    pesanHapus.textContent = `Apakah Anda yakin ingin menghapus buku "${target.title}"?`;
    dialogHapus.showModal();
}

if (toastEl) {
    toastEl.addEventListener('focusin', (event) => {
        if (event.relatedTarget instanceof HTMLElement && !toastEl.contains(event.relatedTarget)) {
            fokusSebelumToast = event.relatedTarget;
        }
    });

    toastEl.addEventListener('beforetoggle', (event) => {
        if (event.newState === 'closed') {
            perluPulihkanFokusToast = toastEl.contains(document.activeElement);
        }
    });

    toastEl.addEventListener('toggle', (event) => {
        if (event.newState === 'closed' && perluPulihkanFokusToast) {
            perluPulihkanFokusToast = false;
            if (fokusSebelumToast?.isConnected) {
                fokusSebelumToast.focus();
            } else {
                btnAdd?.focus();
            }
            fokusSebelumToast = null;
        }
    });
}

if (bookList) {
    bookList.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;

        const card = button.closest('.card');
        const bookId = card?.dataset.id;
        if (!bookId) return;

        if (button.dataset.action === 'toggle-read') {
            const updated = ubahStatusBaca(bookId);
            if (updated) {
                const selector = `.card[data-id="${CSS.escape(bookId)}"] button[data-action="toggle-read"]`;
                bookList.querySelector(selector)?.focus();
            }
        } else if (button.dataset.action === 'remove') {
            mintaKonfirmasiHapus(bookId);
        }
    });
}

if (dialogHapus) {
    dialogHapus.addEventListener('close', () => {
        const action = dialogHapus.returnValue;
        dialogHapus.returnValue = '';

        const bookId = idBukuAkanDihapus;
        idBukuAkanDihapus = null;

        if (action !== 'delete' || !bookId) return;

        const result = hapusBuku(bookId);
        if (!result || !bookList) return;

        const remaining = bookList.querySelectorAll('.card');
        if (remaining.length === 0) {
            btnAdd?.focus();
        } else {
            const nextIndex = Math.min(result.index, remaining.length - 1);
            remaining[nextIndex].querySelector('button[data-action="remove"]')?.focus();
        }
    });
}

if (form && dialog) {
    const textInputs = [judulInput, authorInput].filter(Boolean);

    for (const input of textInputs) {
        input.addEventListener('input', () => {
            input.setCustomValidity('');
        });
    }

    form.addEventListener('submit', (event) => {
        if (event.submitter?.value === 'cancel') {
            for (const input of textInputs) {
                input.setCustomValidity('');
            }
            return;
        }

        for (const input of textInputs) {
            if (!input.value.trim()) {
                input.setCustomValidity('Tidak boleh hanya berisi spasi.');
                event.preventDefault();
                input.reportValidity();
                input.focus();
                return;
            }
        }
    });

    dialog.addEventListener('close', () => {
        const action = dialog.returnValue;
        dialog.returnValue = '';

        if (action === 'submit') {
            const data = new FormData(form);
            tambahBuku(
                data.get('judul'),
                data.get('author'),
                data.get('tahun'),
                data.get('halaman'),
            );
            form.reset();
        } else if (action === 'cancel') {
            form.reset();
        }
    });
}

muatDariStorage();
tampilkanBuku();
