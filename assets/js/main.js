/* Main JS (jQuery + Bootstrap + AOS) */
$(function(){

  // Init AOS
  AOS.init({ once: true, duration: 700, easing: 'ease-out-quart' });

  // Sticky nav style on scroll
  const $nav = $('#mainNav');
  const onScroll = () => {
    if ($(window).scrollTop() > 10) $nav.addClass('scrolled');
    else $nav.removeClass('scrolled');
  };
  onScroll();
  $(window).on('scroll', onScroll);

  // Smooth active link with scrollspy (Bootstrap handles active class)
  // Back to top visibility
  const $back = $('#backToTop');
  const toggleBack = () => { $(window).scrollTop() > 200 ? $back.fadeIn(150) : $back.fadeOut(150); };
  toggleBack();
  $(window).on('scroll', toggleBack);
  $back.on('click', function(){ $('html, body').animate({scrollTop:0}, 500); });

  // Dynamic year
  $('#year').text(new Date().getFullYear());

  // Animate skill bars when in view
  const animateBars = () => {
    $('.progress-bar').each(function(){
      const target = $(this).data('target');
      const rect = this.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0 && !$(this).data('done')){
        $(this).css('width', target + '%').data('done', true);
      }
    });
  };
  animateBars();
  $(window).on('scroll', animateBars);

  // Load projects.json and render cards
  const $grid = $('#projectGrid');
  let allProjects = [];
  const renderCards = (list) => {
    $grid.empty();
    if (!list.length){
      $grid.append('<div class="col-12 text-center text-muted">No featured projects found.</div>');
      return;
    }
    list.forEach(p => {
      const tags = p.tags?.map(t => `<span class="badge bg-light text-dark me-2">${t}</span>`).join(' ') || '';
      const card = $(
        `<div class="col-sm-6 col-lg-4" data-tags="${(p.tags||[]).join(' ').toLowerCase()}">
          <div class="project-card rounded-4 h-100">
            <img class="project-thumb" src="${p.image}" alt="${p.title}">
            <div class="p-3">
              <h5 class="mb-2">${p.title}</h5>
              <p class="text-muted small mb-3">${p.description}</p>
              <div class="d-flex justify-content-between align-items-center">
                <div>${tags}</div>
                <a class="btn btn-sm btn-gradient" href="${p.link}" target="_blank" rel="noopener">Open</a>
              </div>
            </div>
          </div>
        </div>`
      );
      $grid.append(card);
    });
  };

  $.getJSON('data/projects.json')
    .done(function(data){
      allProjects = data.projects || [];
      renderCards(allProjects);
    })
    .fail(function(){
      renderCards([]);
    });

  // Filtering
  $('.filter-btn').on('click', function(){
    $('.filter-btn').removeClass('active'); $(this).addClass('active');
    const filter = $(this).data('filter');
    if (filter === 'all') return renderCards(allProjects);
    const list = allProjects.filter(p => (p.tags || []).map(t => t.toLowerCase()).includes(filter));
    renderCards(list);
  });

  // Contact form — store into localStorage
  const SUB_KEY = 'portfolio_submissions';
  const getSubs = () => JSON.parse(localStorage.getItem(SUB_KEY) || '[]');
  const setSubs = subs => localStorage.setItem(SUB_KEY, JSON.stringify(subs));

  // Bootstrap validation + store
  $('#contactForm').on('submit', function(e){
    e.preventDefault();
    e.stopPropagation();
    const form = this;
    form.classList.add('was-validated');
    if (!form.checkValidity()) return;

    const payload = {
      name: $('#name').val().trim(),
      email: $('#email').val().trim(),
      message: $('#message').val().trim(),
      ts: new Date().toISOString()
    };
    const subs = getSubs();
    subs.push(payload);
    setSubs(subs);

    // Reset
    form.reset();
    form.classList.remove('was-validated');

    // Toast-like feedback
    const toast = $('<div class="position-fixed top-0 start-50 translate-middle-x mt-3 alert alert-success shadow">Thanks! Your message was saved locally.</div>');
    $('body').append(toast);
    setTimeout(()=> toast.fadeOut(300, ()=> toast.remove()), 1800);
  });

  // View submissions (simple modal)
  const modalHtml = `
  <div class="modal fade" id="subsModal" tabindex="-1">
    <div class="modal-dialog modal-lg modal-dialog-scrollable">
      <div class="modal-content bg-dark text-light">
        <div class="modal-header border-0">
          <h5 class="modal-title">Stored Submissions</h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div id="subsList" class="list-group list-group-flush"></div>
        </div>
        <div class="modal-footer border-0">
          <button id="clearSubsBtn" class="btn btn-outline-light">Clear All</button>
          <button class="btn btn-gradient" data-bs-dismiss="modal">Close</button>
        </div>
      </div>
    </div>
  </div>`;
  $('body').append(modalHtml);
  const subsModal = new bootstrap.Modal('#subsModal');

  const renderSubs = () => {
    const list = $('#subsList').empty();
    const subs = getSubs();
    if (!subs.length) return list.append('<div class="text-muted small">No submissions yet.</div>');
    subs.forEach((s,i) => {
      list.append(`<div class="list-group-item bg-transparent text-light">
        <div class="d-flex justify-content-between">
          <div>
            <div class="fw-semibold">${s.name} <span class="text-muted small">&lt;${s.email}&gt;</span></div>
            <div class="small text-muted">${new Date(s.ts).toLocaleString()}</div>
          </div>
          <span class="badge bg-light text-dark">#${i+1}</span>
        </div>
        <p class="mb-0 mt-2">${$('<div>').text(s.message).html()}</p>
      </div>`);
    });
  };

  $('#viewSubmissionsBtn').on('click', function(){
    renderSubs();
    subsModal.show();
  });
  $(document).on('click', '#clearSubsBtn', function(){
    if (confirm('Delete all locally stored submissions?')){
      localStorage.removeItem(SUB_KEY);
      renderSubs();
    }
  });

  // Export JSON file
  $('#exportSubmissionsBtn').on('click', function(){
    const dataStr = JSON.stringify(getSubs(), null, 2);
    const blob = new Blob([dataStr], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'submissions.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  });

});
