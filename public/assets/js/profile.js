(function () {
  var AREAS = [
    'Work, Career & Mission',
    'Money & Finances',
    'Health & Energy',
    'Love & Relationship',
    'Family & Friends',
    'Personal Growth',
    'Fun & Adventure'
  ];
  var SCALE = ['Rough', 'Getting by', 'Solid', 'Strong', 'Outstanding'];
  var BEST = [
    "I'd see the results: the numbers, the outcomes, the proof.",
    "I'd feel it: energy, peace, confidence in my body.",
    "I'd have the freedom. My time would finally be mine.",
    "My people would notice, and they'd say something.",
    "The fear would be gone. I'd stop thinking about it."
  ];
  var UNDER = [
    'Freedom: my time and choices are mine.',
    'Security: no more money or survival pressure.',
    'Peace: the noise and pressure finally stop.',
    'Pride: I can look at what I built and feel it.',
    'Growth: I become the person I know is in there.',
    'Closeness: deeper love with my people.',
    'Purpose: my work actually matters.'
  ];
  var NEEDS = [
    'Certainty: stability, control, knowing what\'s coming.',
    'Variety: newness, adventure, surprise.',
    'Significance: being seen, standing out, mattering.',
    'Connection: love, closeness, belonging.',
    'Growth: becoming more than I was.',
    'Contribution: giving beyond myself.'
  ];
  var PATTERNS = [
    'I lock in and push harder',
    'I pull back and go quiet',
    'I overthink it. I spin without deciding.',
    'I keep everyone happy and lose myself'
  ];
  var WORKS = ['Not at all', 'A little', 'Somewhat', 'Mostly', 'It works, mostly'];
  var COACH = ['Straight talk', 'Gentle and steady', 'Data-driven', 'Challenge me hard'];
  var MIRROR = {
    'I lock in and push harder': "You lock in and push harder. It's gotten you this far, and it works right up until it costs you your energy, your relationships, or your joy. That's not a flaw. It's a strategy that's ready for an upgrade.",
    'I pull back and go quiet': "You pull back under pressure. You protect yourself by going quiet, and the thing you want waits on the other side of the conversation you're not having.",
    'I overthink it. I spin without deciding.': "You overthink. You see every angle. That's a gift, but the decision keeps waiting, and clarity doesn't come from more thinking. It comes from a decision.",
    'I keep everyone happy and lose myself': "You keep everyone happy. It's made you someone people trust, and it's also why your own goals keep moving to the back of the line."
  };
  var MOVES = {
    'Work, Career & Mission': "This week, book one conversation with someone one level ahead of you. Ask them one question: what made the biggest difference at your stage?",
    'Money & Finances': "Tonight, write down every dollar going out monthly. Not to judge it. To see it. Clarity comes before control.",
    'Health & Energy': "Pick one thing: sleep, movement, or food. Change only that one for 14 days. One lever, all the way down.",
    'Love & Relationship': "Tonight, tell the person who matters most one true thing you've been holding back. Start small, but start.",
    'Personal Growth': "Block 30 minutes this week for the thing you keep saying you'll learn. Calendar it, or it isn't real.",
    'Fun & Adventure': "Put one adventure on the calendar in the next 30 days. Booked, not discussed.",
    'Family & Friends': "This week, call one person you've been meaning to reach. No agenda. Just connection."
  };

  var FOCUS_KEYS = {
    'Work, Career & Mission': 'work',
    'Money & Finances': 'money',
    'Health & Energy': 'health',
    'Love & Relationship': 'love',
    'Family & Friends': 'family',
    'Personal Growth': 'growth',
    'Fun & Adventure': 'fun'
  };
  var BEST_KEYS = {
    "I'd see the results: the numbers, the outcomes, the proof.": 'results',
    "I'd feel it: energy, peace, confidence in my body.": 'feel',
    "I'd have the freedom. My time would finally be mine.": 'freedom',
    "My people would notice, and they'd say something.": 'notice',
    "The fear would be gone. I'd stop thinking about it.": 'fear'
  };
  var NEED_KEYS = {
    'Certainty: stability, control, knowing what\'s coming.': 'certainty',
    'Variety: newness, adventure, surprise.': 'variety',
    'Significance: being seen, standing out, mattering.': 'significance',
    'Connection: love, closeness, belonging.': 'connection',
    'Growth: becoming more than I was.': 'growth',
    'Contribution: giving beyond myself.': 'contribution'
  };
  var PATTERN_KEYS = {
    'I lock in and push harder': 'push',
    'I pull back and go quiet': 'quiet',
    'I overthink it. I spin without deciding.': 'overthink',
    'I keep everyone happy and lose myself': 'please'
  };

  var screen = 1;
  var state = {
    ratings: {},
    focus: '',
    best: [],
    why: '',
    under: '',
    needs: [],
    pattern: '',
    works: '',
    coach: ''
  };

  function shortNeed(value) {
    return String(value || '').split(':')[0].replace(/\.$/, '');
  }

  function sentence(value) {
    return String(value || '').replace(/\.+$/, '') + '.';
  }

  function renderWheel() {
    var cx = 200;
    var cy = 188;
    var r = 92;
    var parts = ['<svg viewBox="0 0 400 376" role="img" aria-label="Seven life areas around You">'];
    parts.push('<circle cx="200" cy="188" r="112" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1"></circle>');
    parts.push('<circle cx="200" cy="188" r="40" fill="#000" stroke="#fff" stroke-width="1.5"></circle>');
    parts.push('<text x="200" y="194" text-anchor="middle" fill="#fff" font-size="16" font-family="Playfair Display, Georgia, serif">You</text>');
    AREAS.forEach(function (area, index) {
      var angle = -Math.PI / 2 + (index * 2 * Math.PI) / AREAS.length;
      var x = cx + r * Math.cos(angle);
      var y = cy + r * Math.sin(angle);
      parts.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="#fff"></circle>');
      var lx = cx + 118 * Math.cos(angle);
      var ly = cy + 118 * Math.sin(angle);
      var anchor = Math.cos(angle) > 0.35 ? 'start' : Math.cos(angle) < -0.35 ? 'end' : 'middle';
      if (anchor === 'start') lx = Math.min(lx, 268);
      if (anchor === 'end') lx = Math.max(lx, 132);
      var lines = area === 'Work, Career & Mission' ? ['Work, Career', '&amp; Mission']
        : area === 'Love & Relationship' ? ['Love &amp;', 'Relationship']
        : area === 'Personal Growth' ? ['Personal', 'Growth']
        : area === 'Health & Energy' ? ['Health &amp;', 'Energy']
        : area === 'Money & Finances' ? ['Money &amp;', 'Finances']
        : area === 'Fun & Adventure' ? ['Fun &amp;', 'Adventure']
        : [area.replace(/&/g, '&amp;')];
      lines.forEach(function (line, lineIndex) {
        parts.push('<text x="' + lx.toFixed(1) + '" y="' + (ly + 4 + lineIndex * 12).toFixed(1) + '" text-anchor="' + anchor + '" fill="#fff" font-size="11" font-family="Inter, sans-serif">' + line + '</text>');
      });
    });
    parts.push('</svg>');
    document.getElementById('pf-wheel').innerHTML = parts.join('');
  }

  function choiceButton(label, on) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'pf-choice' + (on ? ' is-on' : '');
    button.textContent = label;
    return button;
  }

  function renderRates() {
    var wrap = document.getElementById('pf-rates');
    wrap.textContent = '';
    AREAS.forEach(function (area) {
      var box = document.createElement('div');
      box.className = 'pf-rate';
      var title = document.createElement('p');
      title.textContent = area;
      var scale = document.createElement('div');
      scale.className = 'pf-scale';
      SCALE.forEach(function (label) {
        var button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        if (state.ratings[area] === label) button.className = 'is-on';
        button.addEventListener('click', function () {
          state.ratings[area] = label;
          renderRates();
        });
        scale.appendChild(button);
      });
      box.appendChild(title);
      box.appendChild(scale);
      wrap.appendChild(box);
    });
    document.getElementById('pf-rate-next').disabled = AREAS.some(function (area) { return !state.ratings[area]; });
  }

  function renderFocus() {
    var wrap = document.getElementById('pf-focus');
    wrap.textContent = '';
    AREAS.forEach(function (area) {
      var button = choiceButton(area, state.focus === area);
      button.addEventListener('click', function () {
        state.focus = area;
        renderFocus();
      });
      wrap.appendChild(button);
    });
    document.getElementById('pf-focus-next').disabled = !state.focus;
  }

  function renderBest() {
    var wrap = document.getElementById('pf-best');
    wrap.textContent = '';
    BEST.forEach(function (label) {
      var button = choiceButton(label, state.best.indexOf(label) !== -1);
      button.addEventListener('click', function () {
        var index = state.best.indexOf(label);
        if (index !== -1) state.best.splice(index, 1);
        else if (state.best.length < 2) state.best.push(label);
        renderBest();
      });
      wrap.appendChild(button);
    });
    document.getElementById('pf-best-next').disabled = state.best.length === 0;
  }

  function renderUnder() {
    var wrap = document.getElementById('pf-under');
    wrap.textContent = '';
    UNDER.forEach(function (label) {
      var button = choiceButton(label, state.under === label);
      button.addEventListener('click', function () {
        state.under = label;
        show(8);
      });
      wrap.appendChild(button);
    });
  }

  function renderNeeds() {
    var wrap = document.getElementById('pf-needs');
    wrap.textContent = '';
    NEEDS.forEach(function (label) {
      var rank = state.needs.indexOf(label);
      var button = choiceButton(label, rank !== -1);
      if (rank !== -1) {
        var mark = document.createElement('small');
        mark.textContent = String(rank + 1) + '  ';
        button.insertBefore(mark, button.firstChild);
      }
      button.addEventListener('click', function () {
        var index = state.needs.indexOf(label);
        if (index !== -1) state.needs.splice(index, 1);
        else if (state.needs.length < 3) state.needs.push(label);
        renderNeeds();
      });
      wrap.appendChild(button);
    });
    document.getElementById('pf-needs-next').disabled = state.needs.length !== 3;
  }

  function renderPattern() {
    var wrap = document.getElementById('pf-pattern');
    wrap.textContent = '';
    PATTERNS.forEach(function (label) {
      var button = choiceButton(label, state.pattern === label);
      button.addEventListener('click', function () {
        state.pattern = label;
        renderPattern();
      });
      wrap.appendChild(button);
    });
    var follow = document.getElementById('pf-follow');
    follow.hidden = !state.pattern;
    var scale = document.getElementById('pf-works');
    scale.textContent = '';
    WORKS.forEach(function (label) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (state.works === label) button.className = 'is-on';
      button.addEventListener('click', function () {
        state.works = label;
        renderPattern();
      });
      scale.appendChild(button);
    });
    document.getElementById('pf-pattern-next').disabled = !state.pattern || !state.works;
  }

  function renderCoach() {
    var wrap = document.getElementById('pf-coach');
    wrap.textContent = '';
    COACH.forEach(function (label) {
      var button = choiceButton(label, state.coach === label);
      button.addEventListener('click', function () {
        state.coach = label;
        show(12);
      });
      wrap.appendChild(button);
    });
  }

  function renderMirror() {
    document.getElementById('pf-mirror').textContent = MIRROR[state.pattern] || '';
    var words = state.why.replace(/\.+$/, '');
    document.getElementById('pf-quote').textContent = "You said: '" + words + ".' That's your real reason. Everything else is logistics.";
  }

  function renderProfile() {
    document.getElementById('pf-out-focus').textContent = state.focus + '. The one that lifts the rest.';
    document.getElementById('pf-out-engine').textContent = shortNeed(state.needs[0]) + ". What's really pulling you.";
    document.getElementById('pf-out-pattern').textContent = sentence(state.pattern) + ' What happens when it gets hard.';
    document.getElementById('pf-out-best').textContent = state.best.map(sentence).join('\n');
    document.getElementById('pf-out-move').textContent = MOVES[state.focus] || '';
  }

  function profileAnswers() {
    return {
      focus: FOCUS_KEYS[state.focus] || '',
      best: state.best.map(function (label) { return BEST_KEYS[label] || ''; }),
      needs: state.needs.map(function (label) { return NEED_KEYS[label] || ''; }),
      pattern: PATTERN_KEYS[state.pattern] || ''
    };
  }

  function revealProfile(emailEnabled) {
    document.getElementById('pf-form').hidden = true;
    document.getElementById('pf-results').hidden = false;
    document.getElementById('pf-book-line').hidden = false;
    document.getElementById('pf-sent').hidden = !emailEnabled;
    document.getElementById('pf-back').hidden = true;
  }

  function show(next) {
    screen = next;
    document.querySelectorAll('.pf-screen').forEach(function (node) {
      var on = Number(node.getAttribute('data-screen')) === screen;
      node.hidden = !on;
      node.classList.toggle('is-active', on);
    });
    document.getElementById('pf-bar').style.width = ((screen / 12) * 100) + '%';
    document.getElementById('pf-step').textContent = screen + ' / 12';
    document.getElementById('pf-back').hidden = screen === 1;
    if (screen === 2) renderWheel();
    if (screen === 3) renderRates();
    if (screen === 4) renderFocus();
    if (screen === 5) renderBest();
    if (screen === 7) renderUnder();
    if (screen === 8) renderNeeds();
    if (screen === 9) renderPattern();
    if (screen === 10) renderMirror();
    if (screen === 11) renderCoach();
    if (screen === 12) {
      renderProfile();
      document.getElementById('pf-results').hidden = true;
      document.getElementById('pf-book-line').hidden = true;
      document.getElementById('pf-sent').hidden = true;
      document.getElementById('pf-form').hidden = false;
    }
    window.scrollTo(0, 0);
  }

  document.querySelectorAll('[data-next]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (screen === 6) {
        state.why = document.getElementById('pf-why').value.replace(/\s+/g, ' ').trim().slice(0, 300);
        if (!state.why) return;
      }
      show(Math.min(12, screen + 1));
    });
  });

  document.getElementById('pf-why').addEventListener('input', function () {
    var value = document.getElementById('pf-why').value;
    document.getElementById('pf-why-count').textContent = value.length + ' / 300';
    document.getElementById('pf-why-next').disabled = !value.trim();
  });

  document.getElementById('pf-back').addEventListener('click', function () {
    if (screen > 1) show(screen - 1);
  });

  document.getElementById('pf-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var email = document.getElementById('pf-email').value.trim();
    var error = document.getElementById('pf-error');
    var button = document.querySelector('#pf-form button');
    error.textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = 'Enter a valid email address.';
      return;
    }
    button.disabled = true;
    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email: email,
        source: '/profile',
        gift: 'peak-humans-profile',
        profile: profileAnswers()
      })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || 'Please try again.');
        revealProfile(Boolean(data.emailEnabled));
      });
    }).catch(function (err) {
      error.textContent = err.message || 'Please try again.';
      button.disabled = false;
      document.getElementById('pf-results').hidden = true;
      document.getElementById('pf-book-line').hidden = true;
      document.getElementById('pf-sent').hidden = true;
    });
  });

  show(1);
})();
