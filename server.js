const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

app.post("/bfhl", (req, res) => {
  const data = req.body.data || [];

  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set();

  const graph = {};
  const childNodesSet = new Set();
  const allNodesSet = new Set();

  for (let item of data) {
    let edge = item.trim();

    if (!/^[A-Z]->[A-Z]$/.test(edge)) {
      invalidEntries.push(item);
      continue;
    }

    const [parent, child] = edge.split("->");

    if (parent === child) {
      invalidEntries.push(item);
      continue;
    }

    if (seenEdges.has(edge)) {
      if (!duplicateEdges.includes(edge)) {
        duplicateEdges.push(edge);
      }
      continue;
    }

    seenEdges.add(edge);

    if (!graph[parent]) graph[parent] = [];

    if (!childNodesSet.has(child)) {
      graph[parent].push(child);
      childNodesSet.add(child);
    }

    allNodesSet.add(parent);
    allNodesSet.add(child);
  }

  function detectCycle(node, visited, stack) {
    if (stack.has(node)) return true;
    if (visited.has(node)) return false;

    visited.add(node);
    stack.add(node);

    for (let child of graph[node] || []) {
      if (detectCycle(child, visited, stack)) return true;
    }

    stack.delete(node);
    return false;
  }

  function constructTree(node) {
    const obj = {};
    for (let child of graph[node] || []) {
      obj[child] = constructTree(child);
    }
    return obj;
  }

  function calculateDepth(node) {
    const children = graph[node] || [];
    if (children.length === 0) return 1;
    return 1 + Math.max(...children.map(calculateDepth));
  }

  let roots = [...allNodesSet].filter(node => !childNodesSet.has(node));

  if (roots.length === 0 && allNodesSet.size > 0) {
    roots = [[...allNodesSet].sort()[0]];
  }

  roots.sort();

  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = "";
  let maxTreeDepth = 0;

  for (let root of roots) {
    const cycleDetected = detectCycle(root, new Set(), new Set());

    if (cycleDetected) {
      hierarchies.push({
        root: root,
        tree: {},
        has_cycle: true
      });
      totalCycles++;
    } else {
      const depth = calculateDepth(root);
      const tree = {};
      tree[root] = constructTree(root);

      hierarchies.push({
        root: root,
        tree: tree,
        depth: depth
      });

      totalTrees++;

      if (
        depth > maxTreeDepth ||
        (depth === maxTreeDepth && largestTreeRoot === "") || root < largestTreeRoot
      ) {
        largestTreeRoot = root;
        maxTreeDepth = depth;
      }
    }
  }

  res.json({
    user_id: "yourname_ddmmyyyy",
    email_id: "your_email@srmist.edu.in",
    college_roll_number: "YOUR_ROLL_NUMBER",
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot
    }
  });
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server is running on http://localhost:3000");
});