# LGU Employee Inventory

A personal lookup of the LGU's employees, grouped by the office they serve in.

## Language

**Employee**:
A person on the LGU's current roster, identified by full name.
_Avoid_: Staff, personnel, worker

**Office**:
The LGU department or national agency an Employee is assigned to, such as MTO or PNP. Sub-offices count as their parent Office.
_Avoid_: Department, division, unit

**Employment Status**:
The kind of appointment an Employee holds: Permanent, Casual, Co-terminous, Job Order, or Contract of Service.
_Avoid_: Type, category, classification

**Job Order (JO)**:
An Employment Status for short, renewable contracts paid by the day.

**Contract of Service (COS)**:
An Employment Status for service contracts. Listed together with Job Order in the source files.

**Needs Review**:
A temporary Employment Status for an imported Employee whose status could not be read from the source files.

**Head of Office**:
An Employee who heads or is officer-in-charge of an Office. A role held in addition to an Employment Status.
_Avoid_: OIC, department head

**Seed**:
The one-time load of Employees from the source Excel files into the app.
_Avoid_: Sync, re-import
