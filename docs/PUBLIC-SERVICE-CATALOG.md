# Public services and enquiry verification

The public monthly offer definitions are in `lib/service-catalog.ts`. Pricing cards,
enquiry labels, published price basis, minimum quantities, and pricing schema are
derived from those definitions. The pricing page lists retained hosting and workload
quotes alongside the packaged services.

A quote link carries a public service and offer ID and may carry an engagement and
quantity. The contact page carefully restores the selection and allows the person
to change it. The Worker validates required fields, selects canonical package and
price labels, and sends the inquiry to the existing Formspree form. Preview hosts
can render the form and reject real delivery. Use a controlled transport for
end-to-end evidence. No contact fields are sent to marketing event collectors.

Use the repository build and test commands before publication. Never test delivery
by sending a synthetic submission to the public Formspree inbox. Confirm a provider
response separately from any downstream mail delivery claim.

## Device counts and term review · December 20, 2026

Personal substitutes one guided tablet for its PC. Family proposes two PCs
sharing one allowance at $99/month, subject to owner review. Neither household
plan counts people. Extra computers and guided tablets share existing storage
and time. Keep account protection and email backup separate. See
`/whats-included` for scope, examples, drive compatibility and restore limits.

Rows are priced in cents. Charge setup once per new piece of equipment.
A direct equipment inquiry accepts an explicit total and a bounded new count,
including zero. A legacy request with a total defaults to full enrollment.
An unknown total shows the unit fee. A builder link can add the new PC and
physical server counts to the existing seven fields. Other services and VMs
on a physical host do not multiply setup. Confirm two named eligible Windows
PCs before quoting the Plus image benefit. Recheck the selected scope before
using any calculated amount. This form neither creates nor changes an agreement.

Run the built Worker tests with outbound submission disabled. Install the
transport mock **before importing the Worker**, because server rendering can
capture the original fetch function and install it again. For an interactive
test, deny external network access to both browser and server, allow loopback
only, and assert one captured payload per accepted quote. Never substitute
the public origin on a networked preview. Use synthetic input only.
