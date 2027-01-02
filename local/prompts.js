// What the model is asked. The first question for a tenant, member or customer is word for word the one that was tested.
const { PROMPTS, SCHEMAS, OPTIONS, parseLine } = require('../evaluation/pointing/run.js');
const TESTED = 'They are the customer, tenant or member, not the company or landlord.';
const ROLES = {
  customer: { label: 'Tenant, member or customer', says: TESTED },
  freelancer: { label: 'Freelancer or supplier', says: 'They are the freelancer or supplier doing the work, not the client.' },
  employee: { label: 'Employee', says: 'They are the employee, not the employer.' },
  owner: { label: 'Landlord or owner', says: 'They are the landlord or owner letting the property, not the tenant.' },
};
if (!PROMPTS.line.includes(TESTED)) throw new Error('The tested prompt has changed.');
const first = (role) => PROMPTS.line.replace(TESTED, ROLES[role].says);

module.exports = { ROLES, first, SCHEMAS, OPTIONS, parseLine };
