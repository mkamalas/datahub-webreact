import React from 'react';
import { TableOutlined } from '@ant-design/icons';

export interface DataForgeDomain {
    name: string;
    description?: string;
    icon?: React.ReactNode;
    subDomains?: DataForgeDomain[];
}

const payer: DataForgeDomain = {
    name: 'Payer',
    icon: <TableOutlined />,
    subDomains: [
        { name: 'Member Eligibility' },
        { name: 'Benefits' },
        { name: 'Claims' },
        { name: 'Sales' },
        { name: 'B2B' },
        { name: 'Insurance plans' },
    ],
};

const provider: DataForgeDomain = {
    name: 'Provider',
    icon: <TableOutlined />,
    subDomains: [
        { name: 'Demographics' },
        { name: 'Contracts' },
        { name: 'Encounters' },
        { name: 'Workflow Insights' },
        { name: 'Panel' },
        { name: 'Performance' },
        { name: 'Fee Schedule' },
        { name: 'Financial Reimbursements' },
    ],
};

const clinical: DataForgeDomain = {
    name: 'Clinical',
    icon: <TableOutlined />,
    description:
        'Clinical Package comprises of legacy Clinical APIs as well as modern OCM clinical APIs. ' +
        'Purpose of these APIs are to provide clinical data for internal UHG applications. ' +
        'APIs are provided to support health services case, Care Management, Advocacy, Clinical Users, ' +
        'Optum Virtual Care, Medical Record, Individual Health Profile.',
    subDomains: [
        { name: 'Utilization Management (UM)' },
        { name: 'Care Management' },
        { name: 'Member Communication' },
        { name: 'Optum Virtual Care' },
        { name: 'Individual Health Profile' },
        { name: 'Medical Record' },
        { name: 'Quality Tracker' },
    ],
};

const financial: DataForgeDomain = {
    name: 'Financial',
    icon: <TableOutlined />,
    description:
        'Optum Financial provides APIs for both internal UHG applications under various LOBs and external ' +
        'direct client applications. APIs are provided for operational integration to support health benefits account ' +
        'management, payment services for consumers and providers, Loan/Credit management for consumers and businesses ' +
        'and to expose various investment products offered to consumers and the investment account details.',
    subDomains: [
        { name: 'Accounts' }, //
        { name: 'Payment' },
        { name: 'Banking' },
        { name: 'Consumers' },
    ],
};

const rx: DataForgeDomain = {
    name: 'Rx',
    icon: <TableOutlined />,
    description: '',
    subDomains: [
        { name: 'Pharmacy Benefit Management' }, //
        { name: 'Prescription Management' },
    ],
};

// TODO: pull these from tags in Datahub, maybe?
export const useDomains = (): DataForgeDomain[] => {
    return [
        payer,
        provider,
        clinical,
        financial,
        rx,
        { name: 'Security', icon: <TableOutlined />, description: '' },
        { name: 'Identity', icon: <TableOutlined />, description: '' },
        { name: 'Engagement', icon: <TableOutlined />, description: '' },
    ];
};
