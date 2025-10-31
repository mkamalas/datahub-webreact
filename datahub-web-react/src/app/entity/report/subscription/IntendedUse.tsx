import { Typography } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';
import StripMarkdownText, { removeMarkdown } from '../../shared/components/styled/StripMarkdownText';

const IntendedUseContainer = styled.div`
    position: relative;
    display: flex;
    flex-direction: column;
`;

const ReadLessText = styled(Typography.Link)`
    margin-right: 2px;
`;

const StyledViewer = styled(Typography.Paragraph)`
    padding-right: 5px;
    padding-top: 6px !important;
`;

type IntendedUseProps = {
    text: string;
};

const ABBREVIATED_LIMIT = 100;

export default function IntendedUse({ text }: IntendedUseProps) {
    const overLimit = removeMarkdown(text).length > ABBREVIATED_LIMIT;
    const [expandedRow, setExpandedRow] = useState(false);
    const handleExpanded = (val) => {
        setExpandedRow(val);
    };

    return (
        <IntendedUseContainer>
            {!!expandedRow || !overLimit ? (
                <>
                    {!!text && <StyledViewer>{text}</StyledViewer>}
                    {!!text && (
                        <>
                            {overLimit && (
                                <ReadLessText
                                    onClick={() => {
                                        handleExpanded(false);
                                    }}
                                >
                                    Read Less
                                </ReadLessText>
                            )}
                        </>
                    )}
                </>
            ) : (
                <>
                    <StripMarkdownText
                        limit={ABBREVIATED_LIMIT}
                        readMore={
                            <>
                                <Typography.Link
                                    onClick={() => {
                                        handleExpanded(true);
                                    }}
                                >
                                    Read More
                                </Typography.Link>
                            </>
                        }
                        shouldWrap
                    >
                        {text}
                    </StripMarkdownText>
                </>
            )}
        </IntendedUseContainer>
    );
}
