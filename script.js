/* Biblioteca Multimedia de Piter - Script */
(function() {
    'use strict';

    let allItems = [];
    let filteredItems = [];
    let genres = new Set();

    const $ = id => document.getElementById(id);
    const grid = $('grid');
    const search = $('search');
    const filterType = $('filterType');
    const filterGenre = $('filterGenre');
    const sortBy = $('sortBy');
    const modal = $('modal');
    const loading = $('loading');
    const noResults = $('noResults');
    const resultsCount = $('resultsCount');
    const stats = $('stats');
    const lastUpdate = $('lastUpdate');

    const TYPE_LABELS = {
        movie: 'Película', show: 'Serie', artist: 'Música', other: 'Otro'
    };
    const TYPE_ICONS = {
        movie: '🎬', show: '📺', artist: '🎵', other: '📹'
    };

    function getPosterPath(item) {
        const id = item.id || item.ratingKey;
        if (!id) return '';
        // Check if local cover exists
        const typeKey = item.type === 'show' || item.type === 'artist' ? item.type : 'movie';
        return `assets/covers/${id}_poster.jpg`;
    }

    function getBackdropPath(item) {
        const id = item.id || item.ratingKey;
        if (!id) return '';
        return `assets/backdrops/${id}_backdrop.jpg`;
    }

    function getPlaceholder(item) {
        const icons = { movie: '🎬', show: '📺', artist: '🎵', other: '📹' };
        return `<div class="card-placeholder">${icons[item.type] || '📁'}</div>`;
    }

    function renderStars(rating) {
        if (!rating) return '';
        const full = Math.floor(rating / 2);
        const half = rating % 2 >= 1;
        let stars = '★'.repeat(full);
        if (half) stars += '½';
        stars += '☆'.repeat(5 - full - (half ? 1 : 0));
        return stars;
    }

    function createCard(item) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.id = item.id;

        const posterPath = getPosterPath(item);
        const year = item.year || '';
        const rating = item.rating || 0;

        card.innerHTML = `
            <div class="card-badge">${TYPE_LABELS[item.type]}</div>
            ${rating ? `<div class="card-rating">⭐ ${rating}</div>` : ''}
            ${posterPath ? 
                `<img class="card-img" src="${posterPath}" alt="${item.title}" loading="lazy" onerror="this.parentElement.innerHTML='${getPlaceholder(item).replace(/'/g, "\\'")}'">` :
                getPlaceholder(item)
            }
            <div class="card-overlay">
                <div class="card-title">${item.title}</div>
                <div class="card-meta">${year ? year + ' · ' : ''}${item.genres ? item.genres.slice(0,2).join(', ') : ''}</div>
            </div>
        `;

        card.addEventListener('click', () => openModal(item));
        return card;
    }

    function renderGrid() {
        grid.innerHTML = '';
        if (filteredItems.length === 0) {
            noResults.style.display = 'block';
            resultsCount.textContent = '';
        } else {
            noResults.style.display = 'none';
            resultsCount.textContent = `${filteredItems.length} resultado${filteredItems.length !== 1 ? 's' : ''}`;
            const fragment = document.createDocumentFragment();
            filteredItems.forEach(item => fragment.appendChild(createCard(item)));
            grid.appendChild(fragment);
        }
    }

    function openModal(item) {
        const posterPath = getPosterPath(item);
        const backdropPath = getBackdropPath(item);

        // Backdrop
        const backdrop = $('modalBackdrop');
        if (backdropPath) {
            backdrop.style.backgroundImage = `url('${backdropPath}')`;
            backdrop.style.display = 'block';
        } else {
            backdrop.style.display = 'none';
        }

        // Poster
        const poster = $('modalPoster');
        if (posterPath) {
            poster.innerHTML = `<img src="${posterPath}" alt="${item.title}" onerror="this.style.display='none'">`;
            poster.style.display = 'block';
        } else {
            poster.style.display = 'none';
        }

        // Title
        $('modalTitle').textContent = item.title;

        // Meta tags
        const meta = [];
        if (item.year) meta.push(item.year);
        if (item.contentRating) meta.push(item.contentRating);
        if (item.duration) meta.push(`${item.duration} min`);
        if (item.studio) meta.push(item.studio);
        if (item.type === 'show' && item.seasons) {
            meta.push(`${item.seasons.length} temporada${item.seasons.length !== 1 ? 's' : ''}`);
            const eps = item.seasons.reduce((a, s) => a + (s.episodes ? s.episodes.length : 0), 0);
            meta.push(`${eps} episodio${eps !== 1 ? 's' : ''}`);
        }
        if (item.type === 'artist' && item.albums) {
            meta.push(`${item.albums.length} álbum${item.albums.length !== 1 ? 'es' : ''}`);
            const tracks = item.albums.reduce((a, al) => a + (al.tracks ? al.tracks.length : 0), 0);
            meta.push(`${tracks} cancione${tracks !== 1 ? 's' : ''}`);
        }
        if (item.originalTitle && item.originalTitle !== item.title) meta.push(`(${item.originalTitle})`);
        $('modalMeta').innerHTML = meta.map(m => `<span>${m}</span>`).join('');

        // Rating
        const ratingDiv = $('modalRating');
        if (item.rating) {
            ratingDiv.innerHTML = `
                <span class="stars">${renderStars(item.rating)}</span>
                <span class="rating-num">${item.rating}</span>
            `;
            ratingDiv.style.display = 'flex';
        } else {
            ratingDiv.style.display = 'none';
        }

        // Summary
        const summary = $('modalSummary');
        summary.textContent = item.summary || '';
        summary.style.display = item.summary ? 'block' : 'none';

        // Extra info
        const extra = $('modalExtra');
        let extraHtml = '';

        if (item.genres && item.genres.length) {
            extraHtml += `<h3>Géneros</h3><div class="tag-list">${item.genres.map(g => `<span class="tag">${g}</span>`).join('')}</div>`;
        }
        if (item.directors && item.directors.length) {
            extraHtml += `<h3>Director${item.directors.length > 1 ? 'es' : ''}</h3><div class="tag-list">${item.directors.map(d => `<span class="tag">${d}</span>`).join('')}</div>`;
        }
        if (item.actors && item.actors.length) {
            extraHtml += `<h3>Reparto</h3><div class="tag-list">${item.actors.map(a => `<span class="tag">${a}</span>`).join('')}</div>`;
        }
        if (item.countries && item.countries.length) {
            extraHtml += `<h3>País</h3><div class="tag-list">${item.countries.map(c => `<span class="tag">${c}</span>`).join('')}</div>`;
        }
        if (item.tagline) {
            extraHtml += `<h3>Frase</h3><p style="color:var(--text-secondary);font-style:italic;font-size:0.85rem;">"${item.tagline}"</p>`;
        }

        // Show episodes
        if (item.type === 'show' && item.seasons) {
            extraHtml += `<h3>Temporadas y Episodios</h3>`;
            item.seasons.forEach(season => {
                extraHtml += `<h3 style="color:var(--gold);font-size:0.85rem;margin-top:0.5rem;">T${season.index}: ${season.title || ''} (${season.episodes ? season.episodes.length : 0} eps)</h3>`;
                if (season.episodes) {
                    extraHtml += `<div class="episode-list">`;
                    season.episodes.forEach(ep => {
                        extraHtml += `<div class="episode-item"><span>E${ep.index}: ${ep.title}</span><span>${ep.rating ? '⭐ ' + ep.rating : ''}</span></div>`;
                    });
                    extraHtml += `</div>`;
                }
            });
        }

        // Show music
        if (item.type === 'artist' && item.albums) {
            extraHtml += `<h3>Álbumes</h3>`;
            item.albums.forEach(album => {
                extraHtml += `<h3 style="color:var(--gold);font-size:0.85rem;margin-top:0.5rem;">💿 ${album.title} (${album.year || ''})</h3>`;
                if (album.tracks) {
                    extraHtml += `<div class="episode-list">`;
                    album.tracks.forEach(track => {
                        extraHtml += `<div class="episode-item"><span>${track.index}. ${track.title}</span><span>${track.duration ? Math.floor(track.duration/60) + ':' + String(track.duration%60).padStart(2,'0') : ''}</span></div>`;
                    });
                    extraHtml += `</div>`;
                }
            });
        }

        extra.innerHTML = extraHtml;
        extra.style.display = extraHtml ? 'block' : 'none';

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    function applyFilters() {
        const query = search.value.toLowerCase().trim();
        const type = filterType.value;
        const genre = filterGenre.value;
        const sort = sortBy.value;

        filteredItems = allItems.filter(item => {
            // Type filter
            if (type !== 'all' && item.type !== type) return false;
            
            // Genre filter
            if (genre !== 'all') {
                const itemGenres = (item.genres || []).map(g => g.toLowerCase());
                if (!itemGenres.includes(genre.toLowerCase())) return false;
            }

            // Search
            if (query) {
                const searchable = [
                    item.title, item.originalTitle, item.studio, item.summary, item.tagline,
                    ...(item.genres || []),
                    ...(item.directors || []),
                    ...(item.actors || []),
                    ...(item.countries || []),
                ].join(' ').toLowerCase();
                if (!searchable.includes(query)) return false;
            }

            return true;
        });

        // Sort
        filteredItems.sort((a, b) => {
            switch (sort) {
                case 'title': return (a.title || '').localeCompare(b.title || '');
                case 'title-desc': return (b.title || '').localeCompare(a.title || '');
                case 'year-desc': return (b.year || 0) - (a.year || 0);
                case 'year-asc': return (a.year || 0) - (b.year || 0);
                case 'rating-desc': return (b.rating || 0) - (a.rating || 0);
                default: return 0;
            }
        });

        renderGrid();
    }

    function populateGenres() {
        genres.clear();
        allItems.forEach(item => {
            (item.genres || []).forEach(g => genres.add(g));
        });
        const sorted = [...genres].sort();
        filterGenre.innerHTML = '<option value="all">Todos</option>';
        sorted.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g;
            opt.textContent = g;
            filterGenre.appendChild(opt);
        });
    }

    function updateStats() {
        const s = {};
        allItems.forEach(item => {
            s[item.type] = (s[item.type] || 0) + 1;
        });
        const parts = [];
        if (s.movie) parts.push(`🎬 ${s.movie} películas`);
        if (s.show) parts.push(`📺 ${s.show} series`);
        if (s.artist) parts.push(`🎵 ${s.artist} artistas`);
        if (s.other) parts.push(`📹 ${s.other} otros`);
        stats.textContent = parts.join(' · ') + ` · Total: ${allItems.length}`;
    }

    // Load data
    async function init() {
        try {
            const response = await fetch('metadata.json');
            if (!response.ok) throw new Error('metadata.json no encontrado');
            const data = await response.json();
            allItems = data.items || [];
            
            if (data.generated) {
                const d = new Date(data.generated);
                lastUpdate.textContent = d.toLocaleDateString('es-ES', { 
                    year: 'numeric', month: 'long', day: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                });
            }

            updateStats();
            populateGenres();
            applyFilters();
            loading.style.display = 'none';
        } catch (e) {
            loading.innerHTML = `<p style="color:var(--accent)">❌ Error cargando datos: ${e.message}</p>`;
        }
    }

    // Events
    search.addEventListener('input', applyFilters);
    filterType.addEventListener('change', applyFilters);
    filterGenre.addEventListener('change', applyFilters);
    sortBy.addEventListener('change', applyFilters);
    $('modalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    init();
})();
