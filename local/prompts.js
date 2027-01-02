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

// A second question, asked only about lines the first one picked out, to let go of lines that only help the signer.
const SECOND = {
  helps: {
    prompt: (role) => `You help a person read a contract before they sign it. ${ROLES[role].says}
You get one line. Decide whether it only helps the signer.
It only helps if every part of it gives the signer something, protects them, limits the other side, or makes the other side act or pay, and no part costs the signer money, ends or limits something of theirs, sets them a deadline, or is vague.

Answer in JSON.
note: a few words on who has to do what.
only_helps: "yes" or "no".`,
    schema: { type: 'object', properties: { note: { type: 'string' }, only_helps: { type: 'string', enum: ['yes', 'no'] } }, required: ['note', 'only_helps'] },
    keep: (a) => (['yes', 'no'].includes(a.only_helps) ? a.only_helps === 'no' : null),
  },
  worst: {
    prompt: (role) => `You help a person read a contract before they sign it. ${ROLES[role].says}
You get one line. Say the worst thing the line itself does to the signer: a payment, a loss, a limit, a deadline, or an important point left unclear. Use only what the line says. Do not imagine problems it does not mention. If it only gives the signer something or binds the other side, the worst is "nothing".

Answer in JSON.
worst: a few words, or "nothing".
matters: "yes" if there is something, "no" if it is nothing.`,
    schema: { type: 'object', properties: { worst: { type: 'string' }, matters: { type: 'string', enum: ['yes', 'no'] } }, required: ['worst', 'matters'] },
    keep: (a) => (['yes', 'no'].includes(a.matters) ? a.matters === 'yes' : null),
  },
};
// Which second question the app asks, if any. Chosen by the rule in evaluation/second-look/criteria.md.
const CHOSEN = null;
module.exports = { ROLES, first, SECOND, CHOSEN, SCHEMAS, OPTIONS, parseLine };
