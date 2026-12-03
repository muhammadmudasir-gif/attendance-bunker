const tests = async ({ window, $, $$, click, type, test, assert, wait }) => {
  const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");

  await test("empty state shows the hint", () => {
    assert.equal($$(".card").length, 0);
    assert($("#empty").classList.contains("show"));
  });

  await test("demo semester renders 5 cards", () => {
    click($("#btn-demo"));
    assert.equal($$(".card").length, 5);
    assert(!$("#empty").classList.contains("show"));
  });

  await test("Discrete Math 26/30 = 86.7% leaves 4 skips", () => {
    const card = $$(".card")[0];
    assert.equal(text(card.querySelector(".card__pct")), "86.7%");
    // floor(26/0.75 - 30) = floor(4.666) = 4
    assert(/skip 4 classes/.test(text(card.querySelector(".verdict"))), text(card.querySelector(".verdict")));
  });

  await test("Data Structures 19/28 is below 75% and needs recovery", () => {
    const card = $$(".card")[1];
    assert(card.classList.contains("card--risk"));
    // ceil((0.75*28 - 19)/0.25) = ceil(8) = 8
    assert(/Attend 8 classes/.test(text(card.querySelector(".verdict"))), text(card.querySelector(".verdict")));
  });

  await test("summary totals are correct", () => {
    assert.equal(text($("#sum-held")), "130");
    assert.equal(text($("#sum-overall")), "74.6%");
    assert.equal(text($("#sum-risk")), "2");
  });

  await test("marking present raises the percentage", () => {
    const card = $$(".card")[1];
    const before = text(card.querySelector(".card__pct"));
    click([...card.querySelectorAll("button")].find((b) => /Present/.test(b.textContent)));
    const after = text($$(".card")[1].querySelector(".card__pct"));
    assert.equal(before, "67.9%");
    assert.equal(after, "69.0%");
    assert.equal(text($$(".card")[1].querySelectorAll(".card__meta b")[0]), "29");
  });

  await test("undo reverts the last mark", () => {
    const card = $$(".card")[1];
    click([...card.querySelectorAll("button")].find((b) => b.textContent === "Undo"));
    assert.equal(text($$(".card")[1].querySelector(".card__pct")), "67.9%");
    assert.equal(text($$(".card")[1].querySelectorAll(".card__meta b")[0]), "28");
  });

  await test("absent +1 lowers the percentage", () => {
    const card = $$(".card")[0];
    click([...card.querySelectorAll("button")].find((b) => /Absent/.test(b.textContent)));
    assert.equal(text($$(".card")[0].querySelector(".card__pct")), "83.9%");
  });

  await test("changing target to 60% rescues the low subject", () => {
    type($("#target"), "60");
    assert.equal(text($("#sum-risk")), "1");   // Technical Writing 9/16 = 56.3%
    assert.equal($$(".card--risk").length, 1);
    assert.equal($$(".card--risk")[0].querySelector("h3 input").value, "Technical Writing");
  });

  await test("target clamps to a sane range", () => {
    type($("#target"), "150");
    assert.equal($("#target").value, "100");
    type($("#target"), "75");
  });

  await test("adding a subject works and rejects blank names", () => {
    type($("#new-name"), "");
    type($("#new-held"), "10");
    type($("#new-attended"), "10");
    $("#add-form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
    assert.equal($$(".card").length, 5);
    type($("#new-name"), "Operating Systems");
    type($("#new-held"), "10");
    type($("#new-attended"), "8");
    $("#add-form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
    assert.equal($$(".card").length, 6);
    assert.equal($$(".card")[5].querySelector("h3 input").value, "Operating Systems");
    assert.equal(text($$(".card")[5].querySelector(".card__pct")), "80.0%");
  });

  await test("state persists to localStorage", () => {
    const raw = window.localStorage.getItem("attendance-bunker-v1");
    assert(raw, "nothing saved");
    const data = JSON.parse(raw);
    assert.equal(data.subjects.length, 6);
    assert.equal(data.target, 75);
  });

  await test("100% target is handled without dividing by zero", () => {
    type($("#target"), "100");
    assert($$(".card").length === 6);
    assert.equal(text($$(".card")[0].querySelector(".card__pct")), "83.9%");
    assert(/On the line|Below target/.test(text($$(".card")[0].querySelector(".verdict"))));
    type($("#target"), "75");
  });
};
module.exports = tests;
