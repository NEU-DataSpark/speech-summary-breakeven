export interface TeamMember {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  github?: {
    handle: string;
    url: string;
  };
  linkedin?: {
    label: string;
    url: string;
  };
  facultyUrl?: string;
  avatarPath?: string;
  avatarAlt?: string;
  initials: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'ladityarsa-ilyankusuma',
    name: 'Ladityarsa Ilyankusuma',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'IanKuzuma',
      url: 'https://github.com/IanKuzuma',
    },
    linkedin: {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/ladityarsa-ian/',
    },
    avatarPath: '/avatars/iankuzuma.png',
    avatarAlt: 'Portrait of Ladityarsa Ilyankusuma (@IanKuzuma)',
    initials: 'LI',
  },
  {
    id: 'billy-saputra',
    name: 'Billy Saputra',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'Billysap',
      url: 'https://github.com/Billysap',
    },
    linkedin: {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/bilsap/',
    },
    avatarPath: '/avatars/billysap.png',
    avatarAlt: 'Portrait of Billy Saputra (@Billysap)',
    initials: 'BS',
  },
  {
    id: 'vinatha-viswanathan',
    name: 'Vinatha Viswanathan',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'VinathaViswanathan',
      url: 'https://github.com/VinathaViswanathan',
    },
    linkedin: {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/vinatha-viswanathan/',
    },
    avatarPath: '/avatars/vinatha-viswanathan.png',
    avatarAlt: 'Portrait of Vinatha Viswanathan (@VinathaViswanathan)',
    initials: 'VV',
  },
  {
    id: 'kun-yu',
    name: 'Kun Yu',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'newbe36524',
      url: 'https://github.com/newbe36524',
    },
    linkedin: {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/newbe36524/',
    },
    avatarPath: '/avatars/newbe36524.png',
    avatarAlt: 'Portrait of Kun Yu (@newbe36524)',
    initials: 'KY',
  },
];

export const STUDY_ADVISOR: TeamMember = {
  id: 'ruidong-ma',
  name: 'Ruidong Ma',
  role: 'Advisor · Assistant Teaching Professor',
  affiliation: 'Mechanical & Industrial Engineering, Northeastern University (Seattle)',
  linkedin: {
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/ruidongma/',
  },
  facultyUrl: 'https://coe.northeastern.edu/people/ma-ruidong/',
  avatarPath: '/avatars/ruidong-ma.png',
  avatarAlt: 'Official Northeastern University portrait of Advisor Ruidong Ma',
  initials: 'RM',
};
