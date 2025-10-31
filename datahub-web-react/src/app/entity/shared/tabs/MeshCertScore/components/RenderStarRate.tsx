import React from 'react';
import { Rate } from 'antd';
import styled from 'styled-components';
import './RenderStarRate.less';

const HeaderText = styled.div`
    padding-left: 4px;
    font-family: 'Enterprise Sans VF';
    line-height: 22px;
    display: flex;
    align-items: center;
    gap: 8px;
`;

export const starMappings = [
    { label: '1 - Star', value: 1 },
    { label: '2 - Star', value: 2 },
    { label: '3 - Star', value: 3 },
    { label: '4 - Star', value: 4 },
];

interface RenderRateProps {
    value: string;
    ruleResult?: string;
    isSmallFont?: boolean;
}

const RenderStarRate: React.FC<RenderRateProps> = ({ value, ruleResult, isSmallFont }) => {
    const matchingStar = starMappings.find((star) => star.label === value);
    const newQualityScore = matchingStar ? matchingStar.value : 0;

    return (
        <div className={isSmallFont ? 'scoreSmallFont' : 'scoreLargeFont'}>
            {!matchingStar ? ( 
                <HeaderText>{value || 'Not Yet Scored'}</HeaderText> // Display the value as-is if no starMapping is defined
            ) : (
                <Rate
                    disabled={true}
                    defaultValue={newQualityScore}
                    count={newQualityScore}
                    style={{
                        color: ruleResult === 'FAILURE' ? '#00000040' : '#0066F5', // Set color to grey if ruleResult was FAILURE
                    }}
                />
            )}
        </div>
    );
};

export default RenderStarRate;