// Botón para limpiar los cuadros de métricas de usuario
const clearUsersBtn = document.getElementById('clear-users-btn');
if (clearUsersBtn) {
    clearUsersBtn.addEventListener('click', () => {
        userMetricsContent.innerHTML = '<p>Ingresa uno o más usuarios para ver sus métricas.</p>';
    });
}
// Navegación de pestañas del sidebar

// Desactivar acción del botón .banner-btn para evitar popups
document.addEventListener('DOMContentLoaded', () => {
    const bannerBtn = document.querySelector('.banner-btn');
    if (bannerBtn) {
        bannerBtn.onclick = (e) => { e.preventDefault(); };
    }
});
const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
const mainContent = document.querySelector('.main-content');
const tabUserMetrics = document.getElementById('user-metrics-tab');
const dashboardSections = Array.from(mainContent.children).filter(e => e !== tabUserMetrics && e.tagName !== 'SCRIPT');


// Lógica de navegación de pestañas
sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        sidebarLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        // Ocultar todas las secciones tipo tab
        Array.from(mainContent.children).forEach(sec => {
            if (sec.classList.contains('tab-section')) sec.style.display = 'none';
        });
        // Mostrar dashboard por defecto
        if (link.getAttribute('href') === '#main-header') {
            Array.from(mainContent.children).forEach(sec => {
                if (!sec.classList.contains('tab-section') && sec.tagName !== 'SCRIPT') sec.style.display = '';
            });
        } else {
            // Ocultar dashboard
            Array.from(mainContent.children).forEach(sec => {
                if (!sec.classList.contains('tab-section') && sec.tagName !== 'SCRIPT') sec.style.display = 'none';
            });
            // Mostrar tab correspondiente
            const target = link.getAttribute('href');
            const section = document.querySelector(target);
            if (section) section.style.display = '';
        }
    });
});

// Asumiendo que hay un formulario con id 'user-search-form' y un contenedor con id 'user-metrics-content'
const userSearchForm = document.getElementById('user-search-form');
const userMetricsContent = document.getElementById('user-metrics-content');

if (userSearchForm && userMetricsContent) {
    userSearchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = userSearchForm.querySelector('input');
        if (!input) return;
        const usernames = input.value.split(',').map(u => u.trim()).filter(Boolean);
        if (!usernames.length) return;
        for (const username of usernames) {
            try {
                const res = await fetch(`https://api.github.com/users/${username}`);
                if (!res.ok) throw new Error('Usuario no encontrado');
                const user = await res.json();
                // Obtener lenguajes más usados y repos populares
                const resRepos = await fetch(user.repos_url + '?per_page=100');
                let langs = {};
                let topRepos = [];
                let topForksRepos = [];
                let totalStars = 0;
                let totalIssues = 0;
                let totalPRs = 0;
                let commitsMsg = 'No disponible vía API pública';
                let mainLang = '';
                let avgStars = 0;
                let antiguedad = 0;
                if (resRepos.ok) {
                    const repos = await resRepos.json();
                    for (const repo of repos) {
                        if (repo.language) langs[repo.language] = (langs[repo.language] || 0) + 1;
                        totalStars += repo.stargazers_count || 0;
                        totalIssues += repo.open_issues_count || 0;
                    }
                    topRepos = repos.sort((a,b)=>b.stargazers_count-a.stargazers_count).slice(0,3);
                    topForksRepos = repos.sort((a,b)=>b.forks_count-a.forks_count).slice(0,3);
                    // Lenguaje principal
                    const langsSortedArr = Object.entries(langs).sort((a,b)=>b[1]-a[1]);
                    mainLang = langsSortedArr.length ? langsSortedArr[0][0] : '';
                    avgStars = repos.length ? (totalStars / repos.length).toFixed(2) : 0;
                    // Antigüedad en años
                    if (user.created_at) {
                        const created = new Date(user.created_at);
                        const now = new Date();
                        antiguedad = ((now - created) / (1000*60*60*24*365)).toFixed(1);
                    }
                    // Buscar PRs creados por el usuario (limitado a 1000 por la API)
                    const prsRes = await fetch(`https://api.github.com/search/issues?q=type:pr+author:${username}`);
                    if (prsRes.ok) {
                        const prsData = await prsRes.json();
                        totalPRs = prsData.total_count;
                    }
                    // Buscar issues creados por el usuario
                    const issuesRes = await fetch(`https://api.github.com/search/issues?q=type:issue+author:${username}`);
                    if (issuesRes.ok) {
                        const issuesData = await issuesRes.json();
                        totalIssues = issuesData.total_count;
                    }
                }
                const langsSorted = Object.entries(langs).sort((a,b)=>b[1]-a[1]);
                // Tarjeta única con todas las métricas y canvas para gráfico
                const cardHTML = `
                    <div class="user-metrics-card">
                        <img src="${user.avatar_url}" alt="avatar" class="user-avatar-large" />
                        <h3>${user.login}</h3>
                        <p>${user.name ? user.name : ''}</p>
                        <div class="user-metrics-stats">
                            <div class="user-metrics-stat">Repos: ${user.public_repos}</div>
                            <div class="user-metrics-stat">Seguidores: ${user.followers}</div>
                            <div class="user-metrics-stat">Siguiendo: ${user.following}</div>
                            <div class="user-metrics-stat">Gists: ${user.public_gists}</div>
                        </div>
                        <div class="user-metrics-stats">
                            <div class="user-metrics-stat">Miembro desde: ${user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</div>
                            <div class="user-metrics-stat">Última actualización: ${user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'N/A'}</div>
                        </div>
                        <p><b>Ubicación:</b> ${user.location ? user.location : 'N/A'}</p>
                        <p><b>Bio:</b> ${user.bio ? user.bio : 'N/A'}</p>
                        <div class="user-metrics-langs">
                            <div class="user-metrics-langs-title">Lenguajes más usados:</div>
                            <ul class="user-metrics-langs-list">
                                ${langsSorted.length ? langsSorted.map(([lang, count]) => `<li>${lang} (${count})</li>`).join('') : '<li>No data</li>'}
                            </ul>
                            <div style="margin:8px 0 4px 0;"><b>Lenguaje principal:</b> ${mainLang || 'N/A'}</div>
                            <canvas class="user-langs-chart" id="langs-chart-${user.login}" height="120" style="margin-top:10px;"></canvas>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Repositorios con más forks:</div>
                            <ul class="top-repos-list">
                                ${topForksRepos.length ? topForksRepos.map(repo => `<li><a href="${repo.html_url}" target="_blank">${repo.name}</a> <span>🍴${repo.forks_count}</span></li>`).join('') : '<li>No data</li>'}
                            </ul>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Promedio de estrellas por repo:</div>
                            <div style="font-size:1.1em;color:#ffd700;"><b>${avgStars}</b></div>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Antigüedad en GitHub:</div>
                            <div style="font-size:1.1em;"><b>${antiguedad} años</b></div>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Repos más populares:</div>
                            <ul class="top-repos-list">
                                ${topRepos.length ? topRepos.map(repo => `<li><a href="${repo.html_url}" target="_blank">${repo.name}</a> <span>⭐${repo.stargazers_count}</span></li>`).join('') : '<li>No data</li>'}
                            </ul>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Organizaciones:</div>
                            <ul class="top-repos-list" id="orgs-${user.login}"><li>Cargando...</li></ul>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Colaboraciones (repos colaborador):</div>
                            <ul class="top-repos-list" id="collabs-${user.login}"><li>Cargando...</li></ul>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Fechas clave:</div>
                            <ul class="user-metrics-langs-list">
                                <li>Miembro desde: ${user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</li>
                                <li>Última actualización: ${user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'N/A'}</li>
                            </ul>
                        </div>
                        <div class="user-metrics-langs" style="margin-top:10px;">
                            <div class="user-metrics-langs-title">Commits, Issues, PRs:</div>
                            <ul class="user-metrics-langs-list">
                                <li><b>Commits:</b> ${commitsMsg}</li>
                                <li><b>Issues públicos creados:</b> ${totalIssues}</li>
                                <li><b>Pull Requests públicos creados:</b> ${totalPRs}</li>
                            </ul>
                            <div style="font-size:0.9em;color:#ffd700;">* Los commits por repo requieren autenticación avanzada y permisos extra.</div>
                        </div>
                        <a href="${user.html_url}" target="_blank" class="widget-btn" style="margin-top:10px;display:inline-block;">Ver en GitHub</a>
                    </div>
                `;
                userMetricsContent.innerHTML += cardHTML;
                setTimeout(() => {
                    const ctx = document.getElementById(`langs-chart-${user.login}`);
                    if (ctx && langsSorted.length && window.Chart) {
                        new Chart(ctx, {
                            type: 'doughnut',
                            data: {
                                labels: langsSorted.map(([lang]) => lang),
                                datasets: [{
                                    data: langsSorted.map(([_, count]) => count),
                                    backgroundColor: [
                                        '#7b2ff2','#f357a8','#ffd700','#627eea','#4be38a','#e34b4b','#232946','#bdb8e3'
                                    ],
                                }]
                            },
                            options: {
                                plugins: { legend: { labels: { color: '#fff' } } },
                                cutout: '65%',
                                responsive: false,
                            }
                        });
                    }
                }, 100);
                // Fetch organizaciones y colaboraciones (async, no bloquea la UI)
                fetch(user.organizations_url).then(r=>r.json()).then(orgs=>{
                    const orgsList = document.getElementById(`orgs-${user.login}`);
                    if (orgsList) orgsList.innerHTML = orgs.length ? orgs.map(o=>`<li><a href='https://github.com/${o.login}' target='_blank'>${o.login}</a> <span style='color:#ffd700;'>ORG</span></li>`).join('') : '<li>No data</li>';
                });
                fetch(user.repos_url + '?type=member&per_page=100').then(r=>r.json()).then(collabs=>{
                    const collabsList = document.getElementById(`collabs-${user.login}`);
                    if (collabsList) collabsList.innerHTML = collabs.length ? collabs.map(c=>`<li><a href='${c.html_url}' target='_blank'>${c.name}</a> <span style='color:#7b2ff2;'>COLAB</span></li>`).join('') : '<li>No data</li>';
                });
            } catch (err) {
                // Mostrar error como tarjeta
                userMetricsContent.innerHTML += `<div class="user-metrics-card"><h3>${username}</h3><p style="color:#e34b4b;">Usuario no encontrado o error al consultar la API.</p></div>`;
            }
        }
    });
}
// Pop-up animado para detalles de Profit y Assets
// Pop-up animado para detalles de Profit y Assets
function showPopup(type) {
    const overlay = document.getElementById('popup-overlay');
    const body = document.getElementById('popup-body');
    if (type === 'profit') {
        body.innerHTML = `<h2>Detalles de Profit</h2>
            <p>Ganancias totales del mes:<br><span style='color:#4be38a;font-size:1.5em;'>+1892.25</span></p>
            <p>Pérdidas:<br><span style='color:#e34b4b;font-size:1.2em;'>-387.47</span></p>
            <ul style='margin-top:18px;'>
                <li>Ingresos: <b>$2500</b></li>
                <li>Gastos: <b>$607.75</b></li>
            </ul>`;
    } else if (type === 'assets') {
        body.innerHTML = `<h2>Detalles de Assets</h2>
            <ul style='margin-top:18px;'>
                <li>Bitcoin: <b>0.14</b></li>
                <li>Ethereum: <b>5.68</b></li>
                <li>Litecoin: <b>1.01</b></li>
            </ul>
            <p style='margin-top:16px;'>Total estimado: <b>$12,500</b></p>`;
    }
    overlay.style.display = 'flex';
    setTimeout(() => overlay.classList.add('active'), 10);
}

function closePopup() {
    const overlay = document.getElementById('popup-overlay');
    overlay.classList.remove('active');
    setTimeout(() => overlay.style.display = 'none', 250);
}
// Mostrar datos generales de GitHub en el dashboard principal usando la API real
document.addEventListener('DOMContentLoaded', async () => {
    // Repositorios públicos y usuarios registrados (aproximados)
    try {
        // Obtener datos de repositorios públicos y usuarios
        const resUsers = await fetch('https://api.github.com/search/users?q=type:user');
        const resRepos = await fetch('https://api.github.com/search/repositories?q=stars:>1&sort=stars&order=desc&per_page=5');

        let publicRepos = '370,000,000+';
        let users = 'N/A';
        let topRepo = 'N/A';
        let topRepos = [];
        let topLangs = {};
        let topUsers = [];

        if (resUsers.ok) {
            const dataUsers = await resUsers.json();
            users = dataUsers.total_count ? dataUsers.total_count.toLocaleString() : 'N/A';
            topUsers = dataUsers.items ? dataUsers.items.slice(0, 5) : [];
        }
        if (resRepos.ok) {
            const dataRepos = await resRepos.json();
            if (dataRepos.items && dataRepos.items.length > 0) {
                topRepo = dataRepos.items[0].full_name + ' ⭐' + dataRepos.items[0].stargazers_count.toLocaleString();
                topRepos = dataRepos.items;
                // Contar lenguajes
                dataRepos.items.forEach(repo => {
                    if (repo.language) {
                        topLangs[repo.language] = (topLangs[repo.language] || 0) + 1;
                    }
                });
            }
        }

        // Poblar tarjetas principales
        document.getElementById('gh-public-repos').textContent = publicRepos;
        document.getElementById('gh-users').textContent = users;
        document.getElementById('gh-top-repo').textContent = topRepo;

        // Poblar lista de top repos
        const topReposList = document.getElementById('top-repos-list');
        topReposList.innerHTML = '';
        topRepos.forEach(repo => {
            const li = document.createElement('li');
            li.innerHTML = `<a href="${repo.html_url}" target="_blank">${repo.full_name}</a> <span style="color:#ffd700;">⭐${repo.stargazers_count.toLocaleString()}</span>`;
            topReposList.appendChild(li);
        });

        // Poblar lenguajes más usados
        const topLangsList = document.getElementById('top-langs-list');
        topLangsList.innerHTML = '';
        Object.entries(topLangs).sort((a,b)=>b[1]-a[1]).forEach(([lang, count]) => {
            const li = document.createElement('li');
            li.textContent = `${lang} (${count})`;
            topLangsList.appendChild(li);
        });
        if (Object.keys(topLangs).length === 0) {
            topLangsList.innerHTML = '<li>No data</li>';
        }

        // Poblar usuarios destacados
        const topUsersList = document.getElementById('top-users-list');
        topUsersList.innerHTML = '';
        topUsers.forEach(user => {
            const li = document.createElement('li');
            li.innerHTML = `<a href="${user.html_url}" target="_blank">${user.login}</a>`;
            topUsersList.appendChild(li);
        });
        if (topUsers.length === 0) {
            topUsersList.innerHTML = '<li>No data</li>';
        }

        // Simular commits recientes y organizaciones activas
        document.getElementById('gh-recent-commits').textContent = '≈ 2,000,000 / día';
        const orgsList = document.getElementById('gh-orgs-list');
        orgsList.innerHTML = '';
        ['microsoft', 'google', 'facebook', 'github', 'apache'].forEach(org => {
            const li = document.createElement('li');
            li.innerHTML = `<a href="https://github.com/${org}" target="_blank">${org}</a>`;
            orgsList.appendChild(li);
        });
    } catch (e) {
        document.getElementById('gh-public-repos').textContent = 'N/A';
        document.getElementById('gh-users').textContent = 'N/A';
        document.getElementById('gh-top-repo').textContent = 'N/A';
    }
});
