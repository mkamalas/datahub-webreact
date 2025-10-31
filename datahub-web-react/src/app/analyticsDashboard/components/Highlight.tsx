import { Card, Typography } from 'antd';
import React from 'react';
//import styled from 'styled-components';
import styled from 'styled-components/macro';

import { formatNumber } from '@app/shared/formatNumber';

import { Highlight as HighlightType } from '@types';

type Props = {
    highlight: HighlightType;
    shortenValue?: boolean;
};

const HighlightCard = styled(Card)`
    width: 160px;
    height: 160px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    line-height: 0;
    margin: 10px;
    box-shadow: ${(props) => props.theme.styles['box-shadow']};
`;

const TitleText = styled(Typography.Text)`
    line-height: 1.4em;
    margin-top: -6px;
    font-family: 'Enterprise Sans VF' !important;
`;
const BodyText = styled(Typography.Text)`
    font-size: 8px;
    line-height: 1.4em;
`;

const NumberContainer = styled(Typography.Title)`
    font-size: 20px !importatnt;
    font-family: 'Enterprise Sans VF' !important;
    color: '#0066F5' !important;
`;

const TitleContainer = styled.div`
    margin-top: -8px;
`;

const BodyContainer = styled.div`
    margin-top: 8px;
`;

export const Highlight = ({ highlight, shortenValue }: Props) => {
    return (
        <HighlightCard>
            <NumberContainer level={2} style={{ color: "#0066F5" }}>
                {(shortenValue && formatNumber(highlight.value)) || highlight.value}
            </NumberContainer>
            <TitleContainer>
                <TitleText strong>{highlight.title}</TitleText>
            </TitleContainer>
            <BodyContainer>
                <BodyText>{highlight.body}</BodyText>
            </BodyContainer>
        </HighlightCard>
    );
};
