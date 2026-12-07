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
