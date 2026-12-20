import { paginate, type Doc } from "./documents";

// Two short made-up documents, so visitors can try the comparison without their own files.

const tender = `Notice inviting tender: construction of Riverside pumping station

1. Scope. The contractor designs, builds and tests a pumping station with a capacity of 40 million litres a day, including the access road and a 33 kV substation.

2. Time for completion. The whole of the works is completed within 18 months of the commencement date.

3. Security. The successful bidder provides a performance bank guarantee of 5% of the contract price within 21 days of the letter of award.

4. Payment. Interim invoices are paid within 30 days of certification by the engineer. Retention of 5% is held from each interim payment.

5. Delay. Liquidated damages are 0.5% of the contract price for each week of delay, up to a limit of 10% of the contract price.

6. Defects. The defects liability period is 24 months from the date of taking over.

7. Subcontracting. The contractor may subcontract up to 30% of the works with the written consent of the employer.

8. Site visit. Bidders may visit the site on any working day before the bid deadline.`;

const contract = `Draft contract agreement: Riverside pumping station

Clause 4. The contractor provides a performance security of 10% of the contract price within 21 days of receiving the letter of award.

Clause 6. The contractor may not subcontract any part of the works.

Clause 8. The time for completion of the whole of the works is 24 months from the commencement date. Delay damages are 0.5% of the contract price per week, limited to 10% of the contract price.

Clause 11. The defects notification period is 24 months after taking over.

Clause 14. The employer pays each interim payment certificate within 56 days of certification. Retention money is 5% of each interim payment.

Clause 17. The contractor insures the works for their full replacement cost until taking over.

Clause 20. Disputes are referred to arbitration seated in New Delhi.`;

export const EXAMPLE: [Doc, Doc] = [
  { name: "Example tender", pages: paginate(tender, 500) },
  { name: "Example contract", pages: paginate(contract, 500) },
];
