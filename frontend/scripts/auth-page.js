(function () {
  const form = document.querySelector('#auth-form');
  const fields = document.querySelector('#register-fields');
  const policyBox = document.querySelector('#policies');
  const message = document.querySelector('#message');
  const switchMode = document.querySelector('#switch-mode');
  let mode = 'login';
  let policies = [];

  function showPolicies(items) {
    policies = items;
    policyBox.replaceChildren();
    for (const policy of items) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.required = policy.is_required;
      input.checked = policy.agreed === true && !policy.needs_reconsent;
      input.dataset.code = policy.code;
      label.append(input, document.createTextNode(' ' + policy.title));
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = '내용 보기';
      const content = document.createElement('p');
      content.textContent = [policy.summary, policy.purpose, policy.items, policy.retention_period, policy.refusal_notice].filter(Boolean).join(' ');
      details.append(summary, content);
      policyBox.append(label, details);
    }
    policyBox.hidden = false;
  }

  function selectedConsents() {
    return policies.map(policy => ({ code: policy.code, version: policy.version,
      agreed: policyBox.querySelectorAll('input')[policies.indexOf(policy)].checked }));
  }

  function accept(session) {
    if (session.consent_required) {
      mode = 'consent';
      fields.hidden = true;
      form.elements.login_id.disabled = true;
      form.elements.password.disabled = true;
      form.elements.email.required = false;
      document.querySelector('#heading').textContent = '이용 동의';
      form.querySelector('[type=submit]').textContent = '동의하고 계속';
      switchMode.hidden = true;
      showPolicies(session.consents);
      return;
    }
    location.assign('/index.html');
  }

  switchMode.addEventListener('click', async () => {
    mode = mode === 'login' ? 'register' : 'login';
    fields.hidden = mode !== 'register';
    form.elements.email.required = mode === 'register';
    form.elements.password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    document.querySelector('#heading').textContent = mode === 'register' ? '회원가입' : '로그인';
    form.querySelector('[type=submit]').textContent = mode === 'register' ? '가입하기' : '로그인';
    switchMode.textContent = mode === 'register' ? '로그인' : '회원가입';
    message.textContent = '';
    policyBox.hidden = true;
    if (mode === 'register') {
      try { showPolicies(await MomentAuth.policies()); }
      catch (error) { message.textContent = error.message; }
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    message.textContent = '';
    try {
      let session;
      if (mode === 'login') session = await MomentAuth.login(form.elements.login_id.value, form.elements.password.value);
      else if (mode === 'consent') session = await MomentAuth.updateConsents(selectedConsents());
      else {
        if (!policies.length) throw new Error('동의 항목을 불러오지 못했어요. 다시 시도해 주세요.');
        session = await MomentAuth.register({ login_id: form.elements.login_id.value,
          password: form.elements.password.value, email: form.elements.email.value,
          nickname: form.elements.nickname.value || null, consents: selectedConsents() });
      }
      accept(session);
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });

  MomentAuth.refresh().then(accept).catch(error => {
    if (error.status !== 401) message.textContent = '서버에 연결하지 못했어요. 연결을 확인해 주세요.';
  });
})();
