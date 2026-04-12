# innerHTML XSS Defense — Always Use DOM Methods

**Extracted:** 2026-02-13
**Context:** Any JavaScript that dynamically renders content into the DOM

## Problem
Using `innerHTML` with any dynamic content (API responses, user input, error messages) creates XSS vectors. Even "safe" hardcoded strings establish a dangerous pattern that future developers copy-paste with unsafe data.

Security auditors will flag ALL innerHTML usage — even hardcoded strings — as violations requiring remediation.

## Solution
Replace every `innerHTML` assignment with DOM construction methods:

```javascript
// BAD — innerHTML (even with hardcoded content)
list.innerHTML = '<li class="item">No items</li>';

// GOOD — DOM methods
list.textContent = "";
var li = document.createElement("li");
li.className = "item";
li.textContent = "No items";
list.appendChild(li);
```

For replacing content in an element:
```javascript
// BAD
el.innerHTML = errorMessage;

// GOOD — textContent escapes HTML automatically
el.textContent = errorMessage;
```

For complex DOM structures (tables, nested elements):
```javascript
// BAD
table.innerHTML = "<thead><tr><th>Key</th><th>Value</th></tr></thead>";

// GOOD
var thead = document.createElement("thead");
var row = document.createElement("tr");
["Key", "Value"].forEach(function(text) {
  var th = document.createElement("th");
  th.textContent = text;
  row.appendChild(th);
});
thead.appendChild(row);
table.appendChild(thead);
```

For select/option elements:
```javascript
// BAD
select.innerHTML = '<option value="a">Alpha</option><option value="b">Beta</option>';

// GOOD
[["a", "Alpha"], ["b", "Beta"]].forEach(function(opt) {
  var o = document.createElement("option");
  o.value = opt[0];
  o.textContent = opt[1];
  select.appendChild(o);
});
```

## When to Use
- Writing ANY JavaScript that puts content into the DOM
- Reviewing code that uses innerHTML, outerHTML, or insertAdjacentHTML
- Building UI components that display API data, user input, or error messages
- During security audit remediation cycles
