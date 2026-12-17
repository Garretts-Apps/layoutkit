-- layoutkit.nvim — LayoutKit snippets and utilities for Neovim
-- Pure-CSS lk-* layout vocabulary snippets.
--
-- Tag, attribute, and value completions come from attrs.lua, which
-- packages/layoutkit/gen.mjs writes from layoutkit.css. scripts/check-package.mjs
-- checks every snippet body below against the same table.

local M = {}

--- Tag -> attribute -> enumerated values. An empty list is a boolean attribute.
M.attributes = require("layoutkit.attrs")

M.components = {
  ["lk-stack"] = {
    prefix = "lkstack",
    body = '<lk-stack gap="${1:md}">\n  $0\n</lk-stack>',
    description = "Vertical flex layout",
  },
  ["lk-row"] = {
    prefix = "lkrow",
    body = '<lk-row gap="${1:md}" align="${2:center}">\n  $0\n</lk-row>',
    description = "Horizontal flex layout",
  },
  ["lk-center"] = {
    prefix = "lkcenter",
    body = '<lk-center overlay="off">\n  $0\n</lk-center>',
    description = "Center content horizontally and vertically, in flow",
  },
  ["lk-box"] = {
    prefix = "lkbox",
    body = '<lk-box padding="${1:md}">\n  $0\n</lk-box>',
    description = "Basic container with padding",
  },
  ["lk-grid"] = {
    prefix = "lkgrid",
    body = '<lk-grid cols="${1:3}" gap="${2:md}" responsive>\n  $0\n</lk-grid>',
    description = "CSS Grid with responsive columns",
  },
  ["lk-spread"] = {
    prefix = "lkspread",
    body = '<lk-spread align="${1:center}">\n  $0\n</lk-spread>',
    description = "Push children to opposite ends (space-between)",
  },
  ["lk-spacer"] = {
    prefix = "lkspacer",
    body = '<lk-spacer size="${1:md}"></lk-spacer>',
    description = "Flexible or fixed space between elements",
  },
  ["lk-divider"] = {
    prefix = "lkdivider",
    body = "<lk-divider></lk-divider>",
    description = "Horizontal divider line; orientation=\"vertical\" for a vertical one",
  },
  ["lk-aspect-ratio"] = {
    prefix = "lkaspect",
    body = '<lk-aspect-ratio ratio="${1:16/9}">\n  $0\n</lk-aspect-ratio>',
    description = "Constrain children to an aspect ratio",
  },
  ["lk-scroll-area"] = {
    prefix = "lkscroll",
    body = '<lk-scroll-area max-h="${1:md}" direction="vertical">\n  $0\n</lk-scroll-area>',
    description = "Scrollable container",
  },
}

local function sorted_keys(tbl)
  local keys = {}
  for key in pairs(tbl or {}) do
    table.insert(keys, key)
  end
  table.sort(keys)
  return keys
end

--- Attribute names LayoutKit styles on a tag, sorted.
---@param tag string
---@return string[]
function M.props(tag)
  return sorted_keys(M.attributes[tag])
end

--- Setup function
---@param opts? table
function M.setup(opts)
  opts = opts or {}

  -- Register snippets with LuaSnip if available. The body is a LSP-style
  -- snippet, so tab stops and defaults come from it.
  local has_luasnip, ls = pcall(require, "luasnip")
  if has_luasnip then
    local snippets = {}
    for _, name in ipairs(sorted_keys(M.components)) do
      local comp = M.components[name]
      table.insert(snippets, ls.parser.parse_snippet({ trig = comp.prefix, dscr = comp.description }, comp.body))
    end

    ls.add_snippets("typescriptreact", snippets)
    ls.add_snippets("javascriptreact", snippets)
    ls.add_snippets("html", snippets)
  end

  -- Register completion source for nvim-cmp if available
  local has_cmp, cmp = pcall(require, "cmp")
  if has_cmp then
    local source = {}
    source.new = function()
      return setmetatable({}, { __index = source })
    end
    source.get_trigger_characters = function()
      return { "<", '"', " " }
    end
    source.complete = function(self, request, callback)
      local items = {}
      local before = request.context.cursor_before_line

      -- Inside an lk-* tag: attribute values after attr=", names after a space.
      local tag = before:match("<(lk%-[%w%-]+)[^<>]*$")
      if tag and M.attributes[tag] then
        local attr = before:match('([%w%-]+)="[^"]*$')
        if attr then
          for _, value in ipairs(M.attributes[tag][attr] or {}) do
            table.insert(items, {
              label = value,
              kind = cmp.lsp.CompletionItemKind.Value,
              detail = string.format("LayoutKit %s %s", tag, attr),
            })
          end
        else
          for _, name in ipairs(M.props(tag)) do
            local values = M.attributes[tag][name]
            table.insert(items, {
              label = name,
              kind = cmp.lsp.CompletionItemKind.Property,
              detail = #values > 0 and table.concat(values, " | ") or "boolean",
            })
          end
        end
        callback({ items = items })
        return
      end

      -- LayoutKit tag completions (after <)
      for _, name in ipairs(sorted_keys(M.attributes)) do
        local comp = M.components[name]
        table.insert(items, {
          label = name,
          kind = cmp.lsp.CompletionItemKind.Module,
          detail = "LayoutKit" .. (comp and (": " .. comp.description) or ""),
          documentation = "Attributes: " .. table.concat(M.props(name), ", "),
        })
      end
      callback({ items = items })
    end

    cmp.register_source("layoutkit", source.new())
  end

  -- User commands
  vim.api.nvim_create_user_command("LayoutKitList", function()
    local lines = { "LayoutKit tags:", "" }
    for _, name in ipairs(sorted_keys(M.attributes)) do
      local comp = M.components[name]
      table.insert(lines, string.format("  <%s>%s", name, comp and (" — " .. comp.description) or ""))
      table.insert(lines, string.format("    Attributes: %s", table.concat(M.props(name), ", ")))
      table.insert(lines, "")
    end
    vim.api.nvim_echo({ { table.concat(lines, "\n"), "Normal" } }, true, {})
  end, { desc = "List all LayoutKit tags and attributes" })
end

return M
