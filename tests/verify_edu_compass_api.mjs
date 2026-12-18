import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { diagnoseStudentProfile, handleEduCompassRequest } from '../edu-compass-api.js';

const dataDir = path.resolve('public/data');
const eduData = JSON.parse(fs.readFileSync(path.join(dataDir, 'edu-compass.json'), 'utf8'));
const cnMacro = JSON.parse(fs.readFileSync(path.join(dataDir, 'china-macro.json'), 'utf8'));
const glData = JSON.parse(fs.readFileSync(path.join(dataDir, 'global-cities.json'), 'utf8'));
const reChina = JSON.parse(fs.readFileSync(path.join(dataDir, 'realestate-china.json'), 'utf8'));

console.log('--- Suite 1: Edu-Compass Dataset Integrity ---');
assert.equal(eduData.meta.brandZh, '学峰智脑 · AI 升学与专业罗盘');
assert.equal(eduData.majors.length, 48, 'Expected 48 core majors');
assert.ok(eduData.cnUniversities.length >= 48, 'Expected >=48 China universities');
assert.equal(eduData.globalUniversities.length, 30, 'Expected 30 Global ROI universities');

const cnCitySet = new Set(cnMacro.cities.map((c) => c.id));
const glCitySet = new Set(glData.cities.map((c) => c.id));
for (const u of eduData.cnUniversities) {
  assert.ok(cnCitySet.has(u.cityId), `Invalid CN city link on ${u.id}: ${u.cityId}`);
}
for (const u of eduData.globalUniversities) {
  assert.ok(glCitySet.has(u.globalCityId), `Invalid Global city link on ${u.id}: ${u.globalCityId}`);
}
console.log(`PASS: ${eduData.majors.length} majors, ${eduData.cnUniversities.length} CN unis, ${eduData.globalUniversities.length} Global unis verified`);

console.log('--- Suite 2: Personalized Diagnosis — Low Budget Physics Student + Pitfall Target Check ---');
const diag1 = diagnoseStudentProfile({
  stage: 'gaokao',
  scoreLevel: 'mid15',
  subjects: ['数学', '物理'],
  traits: ['动手实操', '稳健体制'],
  goal: 'stable',
  budget: 'low',
  targetMajor: '翻译',
  targetSchool: '华北电力'
}, eduData, cnMacro, glData, reChina);

assert.equal(diag1.recommendedMajors.length, 6);
assert.equal(diag1.targetCheck.signal, 'red', 'Targeting pure translation must trigger red pitfall alert');
assert.ok(diag1.globalUniPicks.every((u) => u.budgetWanPerYr <= 18), 'Low budget must only recommend affordable <=18w/yr global unis');
assert.ok(diag1.cnUniTiers.match.length >= 1 && diag1.cnUniTiers.safety.length >= 1);
assert.ok(diag1.recommendedCnCities.length >= 3 && diag1.recommendedGlobalCities.length >= 2);
assert.ok(diag1.aiDeepPrompt.includes('学峰智脑'));
console.log(`PASS: Low-budget diag top majors -> ${diag1.recommendedMajors.slice(0, 3).map(m => m.zh).join(', ')}; Global ROI -> ${diag1.globalUniPicks.map(u => u.zh).join(', ')}`);

console.log('--- Suite 3: Liberal Arts Student (No Physics) Protection ---');
const diag2 = diagnoseStudentProfile({
  stage: 'gaokao',
  scoreLevel: 'high5',
  subjects: ['历史', '政治', '英语'],
  traits: ['人际沟通', '稳健体制'],
  goal: 'stable',
  budget: 'mid',
  targetMajor: '法学'
}, eduData, cnMacro, glData, reChina);

assert.equal(diag2.targetCheck.signal, 'green', 'Law should be green for liberal arts');
assert.ok(!diag2.recommendedMajors.slice(0, 3).some((m) => m.category === '工学' && m.fitSubjects.includes('物理')), 'No physics-gated engineering in top 3 for liberal arts');
console.log(`PASS: Liberal arts top majors -> ${diag2.recommendedMajors.slice(0, 3).map(m => m.zh).join(', ')}`);

console.log('--- Suite 4: /api/edu-compass Worker GET & POST Handler ---');
const mockEnv = {
  ASSETS: {
    async fetch(req) {
      const p = new URL(req.url).pathname.replace(/^\/+/, '');
      return new Response(fs.readFileSync(path.resolve('public', p), 'utf8'), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
};

const getReq = new Request('https://finhub.local/api/edu-compass?quadrant=ai_dividend');
const getRes = await handleEduCompassRequest(getReq, mockEnv, new URL(getReq.url));
assert.equal(getRes.status, 200);
const getBody = await getRes.json();
assert.equal(getBody.majors.length, 14);

const postReq = new Request('https://finhub.local/api/edu-compass', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    stage: 'abroad',
    scoreLevel: 'top1',
    subjects: ['数学', '物理', '英语'],
    traits: ['逻辑推演', '跨国视野'],
    goal: 'abroad',
    budget: 'high',
    targetSchool: 'MIT',
    targetMajor: '人工智能'
  })
});
const postRes = await handleEduCompassRequest(postReq, mockEnv, new URL(postReq.url));
assert.equal(postRes.status, 200);
const postBody = await postRes.json();
assert.equal(postBody.diagnosis.targetCheck.signal, 'green');
assert.ok(postBody.diagnosis.recommendedMajors[0].quadrant === 'ai_dividend');

console.log('ALL EDU COMPASS API TESTS PASSED!');
