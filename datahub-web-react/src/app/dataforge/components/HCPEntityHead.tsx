import React from 'react';
import { Helmet } from 'react-helmet-async';

type HCPEntityHeadProps = {
    overrideTitle?: string;
};

export const HCPEntityHead = ({ overrideTitle }: HCPEntityHeadProps) => {
    const title = overrideTitle || 'Enterprise Data Catalog';
    return (
        <Helmet>
            <title>
                {title}
            </title>
        </Helmet>
    );
};
