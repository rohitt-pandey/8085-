export const initialState = {
  registers: { A: 0, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0 },
  flags: { S: 0, Z: 0, AC: 0, P: 0, CY: 0 },
  memory: new Array(65536).fill(0),
};
export const INSTRUCTION_MAP = {
  'MVI': { bytes: 2, mCycles: 2, tStates: 7 },
  'MOV': { bytes: 1, mCycles: 1, tStates: 4 },
  'ADD': { bytes: 1, mCycles: 1, tStates: 4 },
  'SUB': { bytes: 1, mCycles: 1, tStates: 4 },
  'INR': { bytes: 1, mCycles: 1, tStates: 4 },
  'DCR': { bytes: 1, mCycles: 1, tStates: 4 },
  'STA': { bytes: 3, mCycles: 4, tStates: 13 },
  'LDA': { bytes: 3, mCycles: 4, tStates: 13 },
  'CMP': { bytes: 1, mCycles: 1, tStates: 4 },
  'ANA': { bytes: 1, mCycles: 1, tStates: 4 },
  'ORA': { bytes: 1, mCycles: 1, tStates: 4 },
};

export const executeLine = (line, currentState) => {
  let { registers, flags } = JSON.parse(JSON.stringify(currentState));
  const parts = line.trim().toUpperCase().replace(',', '').split(/\s+/);
  const instruction = parts[0];

  switch (instruction) {

    case 'MVI': // MVI A, 05
      registers[parts[1]] = parseInt(parts[2], 16) & 0xFF;
      break;

    case 'ADD': // ADD B
      const val = registers[parts[1]];
      const sum = registers['A'] + val;
      registers['A'] = sum & 0xFF;
      flags.Z = registers['A'] === 0 ? 1 : 0;
      flags.CY = sum > 0xFF ? 1 : 0;
      break;
    case 'MOV': // MOV A, B
      registers[parts[1]] = registers[parts[2]];
      break;
    case 'STA': // STA 2000 (Store Accumulator at Address)
      const addrStore = parseInt(parts[1], 16);
      currentState.memory[addrStore] = registers['A'];
      break;

    case 'LDA': // LDA 2000 (Load Accumulator from Address)
      const addrLoad = parseInt(parts[1], 16);
      registers['A'] = currentState.memory[addrLoad];
      break;
    case 'SUB': // Subtract Register from A: SUB B
      const subVal = registers[parts[1]];
      const diff = registers['A'] - subVal;
      registers['A'] = diff < 0 ? (diff + 256) & 0xFF : diff & 0xFF;
      
      // Update Flags
      flags.Z = registers['A'] === 0 ? 1 : 0;
      flags.CY = diff < 0 ? 1 : 0; // Borrow
      flags.S = (registers['A'] & 0x80) ? 1 : 0;
      break;

    case 'INR': // Increment Register: INR A
      const targetInr = parts[1];
      registers[targetInr] = (registers[targetInr] + 1) & 0xFF;
      flags.Z = registers[targetInr] === 0 ? 1 : 0;
      flags.S = (registers[targetInr] & 0x80) ? 1 : 0;
      break;

    case 'DCR': // Decrement Register: DCR C
      const targetDcr = parts[1];
      registers[targetDcr] = (registers[targetDcr] - 1 + 256) & 0xFF;
      flags.Z = registers[targetDcr] === 0 ? 1 : 0;
      flags.S = (registers[targetDcr] & 0x80) ? 1 : 0;
      break;

    case 'ANA': // Logical AND with Accumulator: ANA B
      registers['A'] = (registers['A'] & registers[parts[1]]) & 0xFF;
      flags.Z = registers['A'] === 0 ? 1 : 0;
      flags.CY = 0; // ANA always clears Carry
      break;

    case 'ORA': // Logical OR with Accumulator: ORA B
      registers['A'] = (registers['A'] | registers[parts[1]]) & 0xFF;
      flags.Z = registers['A'] === 0 ? 1 : 0;
      flags.CY = 0;
      break;

    case 'CMP': // Compare with Accumulator: CMP B
      const cmpVal = registers[parts[1]];
      const res = registers['A'] - cmpVal;
      flags.Z = (res === 0) ? 1 : 0;
      flags.CY = (registers['A'] < cmpVal) ? 1 : 0;
      break;
  }
  return { registers, flags };
};