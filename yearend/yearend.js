/* 뾰로롱 스튜디오 · 연말정산 간이 계산기 (2026년 귀속)
   기준: 2026년 귀속 · 국세청 연말정산 종합안내·보도자료, 소득세법·조세특례제한법 현행 조문 (2026-12-22 확인)
   모든 계산은 브라우저 안에서만 실행됩니다. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var NUM_IDS = ['gross', 'card', 'check', 'market', 'transit', 'culture', 'rent', 'savings',
    'med-self', 'med-family', 'med-fertility', 'edu-pre', 'edu-uni', 'insurance', 'pension', 'irp', 'giving'];

  function digits(el) {
    if (!el) return 0;
    var v = String(el.value || '').replace(/[^0-9]/g, '');
    return v ? parseInt(v, 10) : 0;
  }
  function fmtInput(el) {
    var v = digits(el);
    el.value = v ? won(v) : '';
  }

  var LIMIT = {
    cardBasicLow: [3000000, 3500000, 4000000],
    cardBasicHigh: [2500000, 2750000, 3000000],
    cardAddLow: 3000000,
    cardAddHigh: 2000000,
    savings: 3000000,
    rent: 10000000,
    medicalGeneral: 7000000,
    eduPre: 3000000,
    eduUni: 9000000,
    insurance: 1000000,
    pensionSavings: 6000000,
    pensionTotal: 9000000,
    givingBase: 10000000,
    standardCredit: 130000
  };

  function cardDeduction(gross, kids, a) {
    var low = gross <= 70000000;
    var th = gross * 0.25;
    var card = a.card, check = a.check, culture = a.culture, market = a.market, transit = a.transit;
    if (!low) { card += culture; culture = 0; }
    var remain = th, t;
    t = Math.min(remain, card); card -= t; remain -= t;
    t = Math.min(remain, check); check -= t; remain -= t;
    t = Math.min(remain, culture); culture -= t; remain -= t;
    t = Math.min(remain, market); market -= t; remain -= t;
    t = Math.min(remain, transit); transit -= t; remain -= t;
    var raw = card * 0.15 + check * 0.30 + culture * 0.30 + market * 0.40 + transit * 0.40;
    var basic = low ? LIMIT.cardBasicLow[kids] : LIMIT.cardBasicHigh[kids];
    var addLimit = low ? LIMIT.cardAddLow : LIMIT.cardAddHigh;
    var addTarget = a.market * 0.40 + a.transit * 0.40 + (low ? a.culture * 0.30 : 0);
    var usedBasic = Math.min(raw, basic);
    var extra = Math.min(Math.max(0, raw - usedBasic), addTarget, addLimit);
    var usedTotal = a.card + a.check + a.culture + a.market + a.transit;
    return {
      th: th, raw: raw, basic: basic, addLimit: addLimit, addTarget: addTarget,
      usedBasic: usedBasic, extra: extra, total: usedBasic + extra, used: usedTotal, low: low
    };
  }

  function medicalCredit(gross, selfMed, famMed, fert) {
    var th = gross * 0.03;
    var famBase = Math.min(Math.max(0, famMed - th), LIMIT.medicalGeneral);
    var rem1 = Math.max(0, th - famMed);
    var selfBase = Math.max(0, selfMed - rem1);
    var rem2 = Math.max(0, th - (famMed + selfMed));
    var fertBase = Math.max(0, fert - rem2);
    return {
      th: th, famBase: famBase, selfBase: selfBase, fertBase: fertBase,
      credit: famBase * 0.15 + selfBase * 0.15 + fertBase * 0.30
    };
  }

  function pensionCredit(gross, ps, irp) {
    var psBase = Math.min(ps, LIMIT.pensionSavings);
    var irpBase = Math.min(irp, Math.max(0, LIMIT.pensionTotal - psBase));
    var base = psBase + irpBase;
    var rate = gross <= 55000000 ? 0.15 : 0.12;
    return { base: base, rate: rate, credit: base * rate };
  }

  function compute() {
    var gross = digits($('gross'));
    if (gross <= 0) return null;
    var kids = parseInt($('kids').value, 10) || 0;
    var taxKids = parseInt($('taxkids').value, 10) || 0;
    var homeless = $('homeless').checked;
    var married = $('married').checked;
    var a = {
      card: digits($('card')), check: digits($('check')), market: digits($('market')),
      transit: digits($('transit')), culture: digits($('culture'))
    };
    var rent = digits($('rent')), savings = digits($('savings'));
    var selfMed = digits($('med-self')), famMed = digits($('med-family')), fert = digits($('med-fertility'));
    var eduPre = digits($('edu-pre')), eduUni = digits($('edu-uni'));
    var insurance = digits($('insurance'));
    var ps = digits($('pension')), irp = digits($('irp'));
    var giving = digits($('giving'));

    var card = cardDeduction(gross, kids, a);

    var savingsBase = (gross <= 70000000 && homeless) ? Math.min(savings, LIMIT.savings) : 0;
    var savingsDeduction = savingsBase * 0.40;

    var rentBase = 0, rentRate = 0;
    if (gross <= 80000000 && homeless) {
      rentBase = Math.min(rent, LIMIT.rent);
      rentRate = gross <= 55000000 ? 0.17 : 0.15;
    }
    var rentCredit = rentBase * rentRate;

    var med = medicalCredit(gross, selfMed, famMed, fert);
    var eduCredit = Math.min(eduPre, LIMIT.eduPre) * 0.15 + Math.min(eduUni, LIMIT.eduUni) * 0.15;
    var insCredit = Math.min(insurance, LIMIT.insurance) * 0.12;
    var pen = pensionCredit(gross, ps, irp);
    var givingCredit = Math.min(giving, LIMIT.givingBase) * 0.15 + Math.max(0, giving - LIMIT.givingBase) * 0.30;
    var childCredit = [0, 250000, 550000, 950000, 1350000][taxKids] || 0;
    var marriageCredit = married ? 500000 : 0;

    var itemized = rentCredit + med.credit + eduCredit + insCredit + givingCredit;
    var useStandard = itemized < LIMIT.standardCredit;
    var standardCredit = useStandard ? LIMIT.standardCredit : 0;
    var taxCredit = (useStandard ? standardCredit : itemized) + pen.credit + childCredit + marriageCredit;

    var incomeDeduction = card.total + savingsDeduction;
    return {
      gross: gross, kids: kids, taxKids: taxKids, homeless: homeless, married: married, a: a,
      card: card, savingsBase: savingsBase, savingsDeduction: savingsDeduction,
      rent: rent, rentBase: rentBase, rentRate: rentRate, rentCredit: rentCredit,
      med: med, eduCredit: eduCredit, insCredit: insCredit, pen: pen,
      giving: giving, givingCredit: givingCredit, childCredit: childCredit, marriageCredit: marriageCredit,
      itemized: itemized, useStandard: useStandard, standardCredit: standardCredit,
      taxCredit: taxCredit, incomeDeduction: incomeDeduction,
      raw: { selfMed: selfMed, famMed: famMed, fert: fert, eduPre: eduPre, eduUni: eduUni, insurance: insurance, ps: ps, irp: irp }
    };
  }

  function row(label, amount, forceHide) {
    var hide = (amount <= 0 && !forceHide) ? ' class="is-zero"' : '';
    return '<dt' + hide + '>' + label + '</dt><dd' + hide + '>' + won(amount) + '원</dd>';
  }

  function render() {
    var box = $('result');
    var r = compute();
    if (!r) {
      box.innerHTML = '<p class="y-empty">총급여를 입력하면 결과가 여기에 나옵니다.</p>';
      return;
    }
    var c = r.card;
    var notes = [];
    notes.push('<b>25% 문턱</b>: ' + won(c.th) + '원 (총급여의 25%) · 연간 카드 등 사용액 합계 ' + won(c.used) + '원.');
    if (c.used <= c.th) {
      notes.push('사용액이 25% 문턱을 넘지 못해 카드 소득공제는 0원입니다. 남은 달 지출이 있다면 문턱을 넘긴 뒤 체크카드·현금영수증(30%)부터 쓰는 편이 유리합니다.');
    } else {
      notes.push('계산 공제액 ' + won(c.raw) + '원 → 기본한도 ' + won(c.basic) + '원' + (c.extra > 0 ? ' + 추가공제 ' + won(c.extra) + '원' : '') + ' 적용.');
    }
    if (r.gross > 70000000) notes.push('총급여 7,000만원 초과: 문화체육 30%와 청약저축 소득공제 대상에서 빠집니다(문화체육 사용액은 신용카드 15%로 계산).');
    if (r.gross > 80000000) notes.push('총급여 8,000만원 초과: 월세 세액공제 대상이 아닙니다.');
    if (!r.homeless && (r.rent > 0 || r.savingsBase > 0 || digits($('savings')) > 0)) notes.push('무주택 체크가 꺼져 있어 월세·청약 공제를 반영하지 않았습니다.');
    if (r.useStandard) notes.push('항목별 세액공제 합계(' + won(r.itemized) + '원)가 표준세액공제(13만원)보다 작아 표준세액공제를 적용했습니다.');
    if (r.rent > 0 && r.homeless && r.gross <= 80000000) notes.push('월세 세액공제: 연 월세 ' + won(r.rent) + '원 중 ' + won(r.rentBase) + '원 한도 × ' + Math.round(r.rentRate * 100) + '%. 2027년 지급분부터 한도가 1,400만원으로 늘어납니다.');
    if (digits($('savings')) > 0 && r.gross <= 70000000 && r.homeless) notes.push('청약저축은 가입 은행에 무주택확인서를 다음 해 2월 말까지 제출해야 공제됩니다.');
    if (r.raw.eduPre > LIMIT.eduPre || r.raw.eduUni > LIMIT.eduUni) notes.push('교육비는 자녀 1명 기준 한도(취학전·초중고 300만, 대학 900만)까지만 반영했습니다.');
    if (r.raw.ps + r.raw.irp > 0) notes.push('연금계좌는 2026년 12월 31일까지 납입된 금액만 2026년 귀속에 들어갑니다.');
    notes.push('의료비는 총급여의 3%(' + won(r.med.th) + '원)를 넘는 금액부터 15%(난임 30%), 일반 부양가족은 연 700만원 한도로 계산했습니다.');
    notes.push('이 계산기는 카드·청약 소득공제와 주요 세액공제만 반영한 간이 추정입니다. 근로소득공제·인적공제·근로소득세액공제·세율은 빠져 있어 실제 결정세액·환급액과 다릅니다.');

    var html = '';
    html += '<p class="y-res-head">2026년 귀속 · 간이 추정</p>';
    html += '<h2 class="y-res-title">예상 공제 결과</h2>';
    html += '<div class="y-res-sum">';
    html += '<div class="y-sum-box"><b>소득공제 합계</b><strong>' + won(r.incomeDeduction) + '원</strong><span>과세표준을 줄이는 금액</span></div>';
    html += '<div class="y-sum-box"><b>세액공제 합계</b><strong>' + won(r.taxCredit) + '원</strong><span>지방소득세 포함 약 ' + won(r.taxCredit * 1.1) + '원</span></div>';
    html += '</div>';

    html += '<div class="y-res-list">';
    html += '<h3>소득공제</h3><dl>';
    html += row('신용카드 등 소득공제', c.total);
    html += row('주택청약종합저축 (40%)', r.savingsDeduction);
    html += '</dl>';
    html += '<h3>세액공제</h3><dl>';
    html += row('월세 세액공제', r.rentCredit);
    html += row('의료비 세액공제', r.med.credit);
    html += row('교육비 세액공제', r.eduCredit);
    html += row('보장성 보험료', r.insCredit);
    html += row('연금계좌 (' + Math.round(r.pen.rate * 100) + '%)', r.pen.credit);
    html += row('기부금', r.givingCredit);
    html += row('자녀세액공제', r.childCredit);
    html += row('혼인세액공제', r.marriageCredit);
    if (r.useStandard) html += row('표준세액공제', r.standardCredit);
    html += '</dl></div>';

    html += '<div class="y-res-notes"><ul>';
    for (var i = 0; i < notes.length; i++) html += '<li>' + notes[i] + '</li>';
    html += '</ul></div>';
    html += '<p class="y-legal-small">기준 확인일 2026-12-22 · 국세청 연말정산 종합안내·소득세법·조세특례제한법 현행 조문 기준의 간이 추정이며 세무 자문이 아닙니다. 최종 금액은 홈택스 간소화 자료와 회사 연말정산 결과로 확인하세요.</p>';

    box.innerHTML = html;
  }

  function bind() {
    NUM_IDS.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () { fmtInput(el); render(); });
    });
    ['kids', 'taxkids', 'homeless', 'married'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', render);
    });
    var form = $('yearend-form');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
    var reset = $('reset');
    if (reset) reset.addEventListener('click', function () {
      NUM_IDS.forEach(function (id) { var el = $(id); if (el) el.value = ''; });
      $('kids').value = '0';
      $('taxkids').value = '0';
      $('homeless').checked = false;
      $('married').checked = false;
      render();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    NUM_IDS.forEach(function (id) { fmtInput($(id)); });
    bind();
    render();
  });
})();
