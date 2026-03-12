const axios = require('axios');

async function submitCode(code, languageId, stdin) {
  const payload = {
    source_code: Buffer.from(code).toString('base64'),
    language_id: languageId,
    stdin: Buffer.from(stdin || '').toString('base64'),
    cpu_time_limit: 2,
    memory_limit: 256000,
    enable_base64_encoding: true,
  };
  const { data } = await axios.post(
    `${process.env.JUDGE0_BASE_URL}/submissions?base64_encoded=true&wait=false`,
    payload
  );
  return data.token;
}

async function getResult(token, maxRetries = 10) {
  for (let i = 0; i < maxRetries; i++) {
    await new Promise(r => setTimeout(r, 1500));
    const { data } = await axios.get(
      `${process.env.JUDGE0_BASE_URL}/submissions/${token}?base64_encoded=true`
    );
    if (data.status.id <= 2) continue; // 1=InQueue 2=Processing
    return {
      statusId:   data.status.id,
      statusDesc: data.status.description,
      stdout: data.stdout ? Buffer.from(data.stdout,'base64').toString() : null,
      stderr: data.stderr ? Buffer.from(data.stderr,'base64').toString() : null,
      time:   data.time,
    };
  }
  throw new Error('Judge0 polling timeout');
}

async function runAllTestCases(code, languageId, testCases) {
  const tokens = await Promise.all(
    testCases.map(tc => submitCode(code, languageId, tc.input))
  );
  const results = await Promise.all(tokens.map(t => getResult(t)));
  return results.map((r, i) => ({
    testCase: i + 1,
    passed: r.statusId === 3 && r.stdout?.trim() === testCases[i].output.trim(),
    expected: testCases[i].output.trim(),
    actual: r.stdout?.trim() || '',
    status: r.statusDesc,
    time: r.time,
  }));
}

module.exports = { submitCode, getResult, runAllTestCases };
