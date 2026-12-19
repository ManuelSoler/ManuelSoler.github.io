export const site = {
  name: 'Manuel Soler',
  role: 'Full Professor of Aerospace Engineering',
  affiliation: 'Universidad Carlos III de Madrid',
  labName: 'Aircraft Operations Lab',
  labUrl: 'https://aircraftoperationslab.com/',
  labNewsUrl: 'https://aircraftoperationslab.com/news/',
  labLinkedIn: 'https://www.linkedin.com/company/aircraft-operations-lab-uc3m/',
  orcid: 'https://orcid.org/0000-0002-4664-1693',
  scopus: 'https://www.scopus.com/authid/detail.uri?authorId=36161339100',
  phdProgramme: 'https://uc3m-phd-aerospace.es/',
  spinOff: 'https://www.aimethods.com/',
};

export interface NavItem {
  label: string;
  href: string;
  /** Pages shown in a drop-down under this entry. */
  children?: { label: string; href: string }[];
}

export const nav: NavItem[] = [
  { label: 'Research', href: '/research/' },
  { label: 'Projects', href: '/projects/' },
  { label: 'Publications', href: '/publications/' },
  { label: 'PhD supervision', href: '/phd-supervision/' },
  { label: 'Books', href: '/book/' },
  { label: 'Teaching', href: '/teaching/' },
  { label: 'Outreach', href: '/outreach/' },
  {
    label: 'Know-How Transfer',
    href: '/software/',
    children: [
      { label: 'Software', href: '/software/' },
      { label: 'Spin-Off', href: '/spin-off/' },
    ],
  },
  { label: 'CV', href: '/cv/' },
];
