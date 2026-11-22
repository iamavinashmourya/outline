/* Direction B · Interactive Learning Universe Interactions */

document.addEventListener('DOMContentLoaded', () => {

  const nodeData = {
    "1": {
      title: "Foundations & Asymptotic Bounds",
      ts: "01:15",
      summary: "Mathematical definitions of Big-O, Omega, and Theta. Formulating computational upper bounds without architectural dependencies.",
      q: "What does Big-O define?",
      a: "The asymptotic worst-case upper bound as input approaches infinity."
    },
    "2": {
      title: "Two-Pointer Invariants & Convergence",
      ts: "04:30",
      summary: "Shrinking the search space in-place from both array boundaries. Proving that no valid solution is skipped during monotonic pointer movement.",
      q: "Why does two-pointer run in O(N)?",
      a: "Because each pointer visits every element at most once without backtracking."
    },
    "3": {
      title: "Recursion Trees & Call Stack Limits",
      ts: "07:15",
      summary: "Modeling stack frames as directed acyclic execution trees. Calculating auxiliary memory overhead and avoiding stack overflow.",
      q: "What defines recursion depth?",
      a: "The maximum number of active frames simultaneously allocated on the thread call stack."
    },
    "4": {
      title: "Binary Search Boundary Invariants",
      ts: "08:42",
      summary: "Revisiting monotonic arrays. Proving low <= high invariants and eliminating boundary off-by-one errors across rotated pivot arrays.",
      q: "When can binary search be applied to an unsorted array?",
      a: "When a monotonic predicate P(x) exists such that P(x) is false for x < pivot and true for x >= pivot."
    },
    "5": {
      title: "Sliding Window Optimization Patterns",
      ts: "12:10",
      summary: "Dynamic vs fixed window expansion and contraction. Maintaining running window aggregates in O(1) time.",
      q: "How does sliding window achieve O(N) over subsegments?",
      a: "By updating state differentially rather than re-computing the window from index 0."
    },
    "6": {
      title: "Dynamic Programming State Space Graphs",
      ts: "16:45",
      summary: "Transforming overlapping subproblems into topological memoization matrices. Transition equations and space reduction.",
      q: "What is optimal substructure?",
      a: "When the optimal solution to a problem contains optimal solutions to its constituent subproblems."
    }
  };

  // Node Click Handlers
  const nodes = document.querySelectorAll('.graph-node');
  const drawer = document.getElementById('node-inspector');
  const inspTitle = document.getElementById('insp-title');
  const inspDesc = document.getElementById('insp-desc');
  const tsBadge = document.querySelector('.inspector-badge-ts');
  const pill = document.querySelector('.inspector-pill');
  const cpQ = document.querySelector('.cp-question');
  const cpA = document.querySelector('.cp-answer');

  nodes.forEach(node => {
    node.addEventListener('click', () => {
      const id = node.dataset.node;
      const data = nodeData[id];
      if (data) {
        inspTitle.textContent = data.title;
        inspDesc.textContent = data.summary;
        tsBadge.textContent = `TIMESTAMP: ${data.ts}`;
        pill.textContent = `MILESTONE 0${id}`;
        cpQ.textContent = data.q;
        cpA.textContent = data.a;
        if (drawer) drawer.style.display = 'flex';
      }
    });
  });

  const closeBtn = document.getElementById('inspector-close');
  if (closeBtn && drawer) {
    closeBtn.addEventListener('click', () => {
      drawer.style.display = 'none';
    });
  }

  // Quick Graph Selector
  const qgBtns = document.querySelectorAll('.qg-btn');
  const graphDisplay = document.getElementById('graph-display-name');
  qgBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      qgBtns.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      if (btn.dataset.graph === 'dsa') {
        graphDisplay.textContent = 'Data Structures & Algorithm Invariants';
      } else if (btn.dataset.graph === 'ml') {
        graphDisplay.textContent = 'Transformer Math & Attention Matrices (32 Lessons)';
      } else if (btn.dataset.graph === 'systems') {
        graphDisplay.textContent = 'Distributed Consensus & Raft States (MIT 6.824)';
      }
    });
  });

  // Terminal Form Submit
  const launcher = document.getElementById('atlas-launcher');
  if (launcher) {
    launcher.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('atlas-url-input');
      if (input && input.value) {
        window.location.href = `/login?callbackUrl=${encodeURIComponent('/new?url=' + input.value.trim())}`;
      }
    });
  }

});
