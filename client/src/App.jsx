import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Container, Row, Col, Button, Card, Table, Accordion } from 'react-bootstrap';
import { initialState, executeLine } from './engine/processor';

const INSTRUCTION_MAP = {
  'MVI': { bytes: 2, mCycles: 2, tStates: 7, flags: 'None' },
  'MOV': { bytes: 1, mCycles: 1, tStates: 4, flags: 'None' },
  'ADD': { bytes: 1, mCycles: 1, tStates: 4, flags: 'All' },
  'SUB': { bytes: 1, mCycles: 1, tStates: 4, flags: 'All' },
  'INR': { bytes: 1, mCycles: 1, tStates: 4, flags: 'S, Z, AC, P' },
  'DCR': { bytes: 1, mCycles: 1, tStates: 4, flags: 'S, Z, AC, P' },
  'STA': { bytes: 3, mCycles: 4, tStates: 13, flags: 'None' },
  'LDA': { bytes: 3, mCycles: 4, tStates: 13, flags: 'None' },
  'CMP': { bytes: 1, mCycles: 1, tStates: 4, flags: 'All' },
  'ANA': { bytes: 1, mCycles: 1, tStates: 4, flags: 'S, Z, P, AC=1, CY=0' },
  'ORA': { bytes: 1, mCycles: 1, tStates: 4, flags: 'S, Z, P, AC=0, CY=0' },
};

function App() {
  const [cpu, setCpu] = useState(initialState);
  const [code, setCode] = useState("MVI A, 0A\nMVI B, 05\nADD B\nSTA 2000");
  const [analysis, setAnalysis] = useState([]);

  useEffect(() => {
    const lines = code.split('\n');
    let currentAddr = 0xC000; 
    
    const report = lines.map((line) => {
      const cleanLine = line.trim().toUpperCase().replace(',', '');
      const parts = cleanLine.split(/\s+/);
      const inst = parts[0];
      
      if (!inst) return null;

      const info = INSTRUCTION_MAP[inst] || { bytes: 1, mCycles: 1, tStates: 4, flags: 'N/A' };
      
      const row = {
        address: currentAddr.toString(16).toUpperCase() + "H",
        mnemonic: line,
        bytes: info.bytes,
        mCycles: info.mCycles,
        tStates: info.tStates,
        affectedFlags: info.flags
      };
      
      currentAddr += info.bytes;
      return row;
    }).filter(row => row !== null);

    setAnalysis(report);
  }, [code]);

  const handleRun = () => {
    // Reset to fresh state but maintain the memory array structure
    let currentState = { 
        ...initialState,
        registers: { ...initialState.registers },
        flags: { ...initialState.flags },
        memory: [...initialState.memory] 
    };

    code.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed) {
        // Execute line and update the reference to currentState immediately
        const result = executeLine(trimmed, currentState);
        currentState = {
          ...currentState,
          registers: { ...result.registers },
          flags: { ...result.flags },
          memory: result.memory ? [...result.memory] : currentState.memory
        };
      }
    });
    setCpu(currentState);
  };

  const renderMemory = () => {
    const start = 0x2000;
    const range = Array.from({ length: 10 }, (_, i) => start + i);
    if (!cpu || !cpu.memory) return <div className="text-muted small p-2 text-center">Initializing...</div>;

    return (
      <Table striped bordered hover size="sm" className="mt-2 small font-monospace">
        <thead className="table-dark">
          <tr><th>Addr</th><th>Data</th></tr>
        </thead>
        <tbody>
          {range.map(addr => (
            <tr key={addr}>
              <td>{addr.toString(16).toUpperCase()}H</td>
              <td className="fw-bold text-primary">
                {cpu.memory[addr] !== undefined ? cpu.memory[addr].toString(16).toUpperCase().padStart(2, '0') : "00"}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    );
  };

  return (
    <Container fluid className="bg-light min-vh-100 p-4">
      <h2 className="mb-4 fw-bold text-dark">Intel 8085 Visualizer</h2>
      
      <Row>
        <Col lg={7}>
          <Card className="shadow-sm border-0 mb-4">
            <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
              <span>Assembly Editor</span>
              <div>
                <Button variant="danger" size="sm" className="me-2" onClick={() => setCpu(initialState)}>Reset CPU</Button>
                <Button variant="light" size="sm" onClick={handleRun}>▶ Assemble & Run</Button>
              </div>
            </Card.Header>
            <Card.Body className="p-0">
              <textarea 
                className="form-control font-monospace p-3" 
                rows="12" 
                value={code}
                onChange={(e) => setCode(e.target.value)}
                style={{ border: 'none', resize: 'none', backgroundColor: '#282c34', color: '#98c379', outline: 'none' }}
              />
            </Card.Body>
          </Card>

          {analysis.length > 0 && (
            <Card className="shadow-sm border-0">
              <Card.Header className="bg-dark text-white font-monospace small">Instruction Details</Card.Header>
              <Table hover responsive size="sm" className="mb-0 text-center">
                <thead className="table-secondary">
                  <tr className="small">
                    <th>Address</th><th>Mnemonic</th><th>Bytes</th><th>T-States</th><th>Flags Affected</th>
                  </tr>
                </thead>
                <tbody className="font-monospace small">
                  {analysis.map((row, idx) => (
                    <tr key={idx}>
                      <td className="text-muted">{row.address}</td>
                      <td className="text-start ps-3">{row.mnemonic}</td>
                      <td>{row.bytes}</td>
                      <td className="text-danger fw-bold">{row.tStates}</td>
                      <td className="small text-muted">{row.affectedFlags}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          )}
        </Col>

        <Col lg={5}>
          <Card className="shadow-sm border-0 mb-3">
            <Card.Header className="bg-secondary text-white py-1 small">Registers</Card.Header>
            <Card.Body>
              <Row className="g-2 text-center">
                {Object.entries(cpu.registers).map(([reg, val]) => (
                  <Col xs={4} key={reg}>
                    <div className="bg-white border rounded p-1">
                      <div className="text-muted" style={{ fontSize: '0.7rem' }}>{reg}</div>
                      <div className="fw-bold">{val.toString(16).toUpperCase().padStart(2, '0')}H</div>
                    </div>
                  </Col>
                ))}
              </Row>
            </Card.Body>
          </Card>

          <Card className="shadow-sm border-0 mb-3">
            <Card.Header className="bg-info text-white py-1 small">Status Flags</Card.Header>
            <Card.Body className="d-flex justify-content-around py-2">
              {Object.entries(cpu.flags).map(([f, v]) => (
                <div key={f} className="text-center">
                  <div className="fw-bold small">{f}</div>
                  <span className={`badge ${v ? 'bg-warning text-dark' : 'bg-light text-muted border'}`}>{v}</span>
                </div>
              ))}
            </Card.Body>
          </Card>

          <Card className="shadow-sm border-0 mb-3">
            <Card.Header className="bg-dark text-white py-1 small">Memory (2000H - 2009H)</Card.Header>
            <Card.Body className="p-2">{renderMemory()}</Card.Body>
          </Card>

          <Accordion className="small shadow-sm">
            <Accordion.Item eventKey="0">
              <Accordion.Header className="fw-bold">Instruction Cheat Sheet</Accordion.Header>
              <Accordion.Body className="p-0">
                <Table size="sm" className="mb-0">
                    <thead className="table-light">
                        <tr><th>Inst.</th><th>Meaning</th><th>Flags</th></tr>
                    </thead>
                    <tbody className="small">
                        <tr><td><code>MOV R1,R2</code></td><td>Copy R2 to R1</td><td>None</td></tr>
                        <tr><td><code>MVI R,Data</code></td><td>Load Immediate</td><td>None</td></tr>
                        <tr><td><code>ADD R</code></td><td>Add to Acc.</td><td>All</td></tr>
                        <tr><td><code>SUB R</code></td><td>Sub from Acc.</td><td>All</td></tr>
                        <tr><td><code>INR R</code></td><td>Increment</td><td>All except CY</td></tr>
                        <tr><td><code>ANA R</code></td><td>Logical AND</td><td>S,Z,P (CY=0)</td></tr>
                    </tbody>
                </Table>
              </Accordion.Body>
            </Accordion.Item>
          </Accordion>
        </Col>
      </Row>
    </Container>
  );
}

export default App;