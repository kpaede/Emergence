# The argument workshop in Markdown

[Deutsch](notation.de.md) · [Complete example with nested cards and footnote](freedom.md)

```markdown
---
eome-view: workshop
eome-outline-format: 2
eome-notation: en
---
- An ordinary thought
- Card type: Statement/Working thesis
  ID: a
  Freedom requires alternatives.
- Card type: Example
  ID: b
  Connection r1: [Freedom requires alternatives.](#^a)
  Relation type: Support/Illustrates
  Line label: Everyday case
  I can choose between two paths.
- Card type: Question
  Connection r2: [Everyday case](#^b "r1")
  Relation type: Criticism
  Are both paths accessible?
```

## Outline and text

The classic mind map and the workshop edit the same list. `eome-view: workshop` selects the workshop and implies multiline outline format 2 if the format is absent. Opening a document leaves ordinary thoughts unmarked. Use one tab per level before a child item. Use the same tabs followed by two spaces for each continuation line, including empty lines, paragraphs, internal lists and code blocks. `- [x] ` and `- [ ] ` specify review status on a definition. Outline nesting does not determine the argument direction.

Only `Card type: `, `ID: ` or `Reuse: ` at the start of an item opens a property block. An ID alone implies a statement. Use exact spelling followed by a colon and space. Local properties are text lines. Only document frontmatter uses YAML. Quotes, `#` and colons in free text are literal.

The first other line belongs to the body, even if empty. An unknown key-like line ends the header with a diagnostic. Properties never resume inside the body. Escape a reserved first line as `Card type\: Statement` or `Target\: literal`. Add another backslash for a literal backslash before that colon. The card editor escapes automatically. Invalid known values and duplicate single fields prevent parsing.

For multiline text use `|N` followed by exactly N lines, each indented two **additional** spaces. This applies to Name, Citation, Context, Summary, Facet, Source type, Comment, Line label and Explanation. The writer also uses this form to preserve surrounding whitespace and literal values such as `|2`.

```markdown
- Card type: Source
  Source type: Publication
  Citation: |2
    First line
    Second line
  Compare [@author, p. 12].
```

## Identity and editing

A definition owns the shared content. `Reuse: [Title](#^a)` followed by `Placement: p2` displays it elsewhere. Each placement can have its own draft status. The workshop arranges all cards and junctions according to the outline. Opening a document preserves stored positions and offsets but ignores them for layout. The original placement defaults to the definition ID. IDs start with an ASCII letter followed by ASCII letters, numbers or hyphens. Case matters. Definitions, additional placements, relations and named comments require unique IDs in the document. Generated IDs use `e-` followed by 24 random hex digits. They are independent of type and content. Moving a card or removing its links keeps assigned IDs. When writing by hand, give a target an ID before referencing it and keep the ID stable.

The first slash separates the base type from an optional free single-line subtype without surrounding spaces. Further slashes are allowed. The same applies to relation types. Suggestions such as “Objection” have no fixed effect. The connection determines the function in context. Repeat `Facet` for additional classifications. Notation and UI language are independent. `eome-notation: de` or `en` overrides `eome-language` and the default setting. Use **Export → Document notation** to convert keys and controlled values. Free subtypes, labels and scientific prose keep their language.

### Connections and junctions

Drop onto the lower half of a card to make it the parent. The existing parent connection follows the move and keeps its type unless you choose another. If the destination is already connected, both references remain intact. **Neutral line** shows a connection without a relation type. **No line** or Delete removes the selected connection and keeps the outline intact. Hover or tab between a parent and child to reveal a dashed guide. Click it or press Enter and choose a type under **Relation**. Removing a cross-link leaves no guide unless the cards also share a parent-child connection.

Drag the sample or drag a card type, relation, direction, line pattern or weight directly from the palette. The dragged control sets that property, and the sample supplies the remaining settings. Drag the bottom handle into empty space to create a child with the current settings. Drag it onto another card to connect the two.

Select cards and choose **Create complex** to group them freely. Double-click the group name to change it.

Each `Connection r1: [Title](#^a)` begins a relation from the current card. Parallel connections may share a target. `From` adds participants. `None` or an omitted relation type creates an untyped connection. Arrows point towards the target by default, except for `None` and `Tension` which have no arrow. Set the line label independently. For a relation about another relation, the Markdown link title identifies the target relation. Its address points to the defining card and follows the relation if its owner changes. Separate multiple links with `, `. An optional `Reference` points back without creating another relation.

```markdown
- Card type: Junction
  ID: j1
  Name: Joint reason
  From: [Will](#^w), [Action](#^h)
  Target: [Freedom](#^f)
  Relation type: Support/Enables
  Inferential strength: Strong
```

This example requires three existing target cards. Choose **Building blocks → Card → Junction** and drag the dot onto a card. Dropping it as a child with a relation selected creates a regular connection. Drag a connector from another card onto the dot. Double-click the dot or its name to label it. Select a line to highlight its settings under **Relation**. Double-click the line to edit its label. The shared From and Target notation above is available in Markdown. Newly drawn connections can be edited independently. A junction can remain incomplete. It has its own outline item, keeps its identity as participants change and contributes connections to the essay without adding a paragraph. A criticism may target it directly. Drawn segments need no individual IDs.

**Link labels in semantic fields are managed automatically.** On save, the name takes precedence over the first paragraph, subtype and base type. Labels longer than 60 characters use at most 57 characters and an ellipsis. A relation uses its line label, subtype or type in that order. Markdown punctuation is escaped. Custom aliases in these fields are replaced on synchronization. Ordinary body links, citations and titles remain untouched. Updates are local to one note or companion section. Manual Markdown edits trigger updates after saving. Missing targets are never guessed from text.

`ID` is an EOME identifier. Obsidian does not reliably associate native block anchors with the correct item in nested multiline lists. The plugin handles ordinary same-tab jumps to `#^id` with native blocks taking precedence. Without the plugin, jumps, block embeds and native backlinks are not guaranteed.

Connections meet the perimeter of the ring. Its comment icon sits at the upper right. The name moves into an available gap. In the essay, empty unnamed targets show their type and position in the document.

## Other properties

`Link l1: Evidence [Source](#^q)` opens a formal link with an optional line label. `Comment k1: Text` opens a comment with an optional ID, `Resolved` and `Verdict`. Write card fields first, then any number of connections, formal links and comments with their respective fields. Place a junction’s own line properties before those blocks.

`Inference` requires premises and a conclusion. `Argument` can group multiple steps via `Inferences`. Frame fields assign local functions to members. `Logic` uses `==`, `><`, `!` or `|` followed by a space and a list of targets. `Subdebate` also accepts a list. `Essay part` identifies an introduction or conclusion on an essay card. Repeat `Ignore check` for each rule ID. Acceptance applies to statements and their variants, reliability to sources, inferential strength to inferences, junctions, statements and arguments. Position and offset use `x, y` with integers for offsets. Use only one of these fields. Width is a positive integer.

## Field reference

| Key | Value |
|---|---|
| Card type | Statement · Argument · Concept · Example · State of affairs · Question · Junction · Inference · Source · Criterion · Essay · Category · Comment · Note |
| ID | ID |
| Placement | ID |
| Reuse | One reference |
| Name | Free text |
| Draft | Yes · No |
| Position | x, y |
| Offset | x, y |
| Width | 1, 2, … |
| Collapsed | Yes · No |
| Summary | Free text |
| Citation | Free text |
| Context | Free text |
| Source type | Source · Own assumption · Assertion · Definition · Case study · Common belief · Data · Event · Example · Expert opinion · Law · Media · Personal experience · Publication · Quotation · Statistic · Web source · or free text |
| Facet | Free text |
| Structure | Visual frame · Complex · Argument complex · Developmental complex |
| Members | Reference list |
| Frame premises | Reference list |
| Frame conclusion | Reference list |
| Initial | Reference list |
| Moment | Reference list |
| Result | Reference list |
| Premises | Reference list |
| Conclusion | One reference |
| Inferences | Reference list |
| Inference stance | Support · Attack · Reply |
| Essay part | Introduction · Conclusion |
| Acceptance | Accepted · Uncertain · Rejected |
| Inferential strength | Strong · Weak · No force |
| Reliability | Reliable · Questionable · Unreliable |
| Ignore check | ID |
| Comment [ID] | Free text |
| Resolved | Yes · No |
| Verdict | Positive · Needs work · Problem |
| Connection ID | One reference |
| Link ID | Support · Attack · Undercut · Evidence · Annotation · Assessment · Essay for + reference |
| Reference | Reference list |
| From | Reference list |
| Target | One reference |
| Relation type | None · Support · Criticism · Determination · Grounding · Elucidation · Tension · Development |
| Direction | To target · From target · Bidirectional · No arrow |
| Line label | Free text |
| Explanation | Free text |
| Line weight | Thin · Medium · Thick · Very thick |
| Line style | Dashed · Dotted · Solid |
| Process | One reference |
| Logic | Operator and reference list |
| Subdebate | Reference list |
