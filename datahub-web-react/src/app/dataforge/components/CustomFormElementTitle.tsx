
import { InfoCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import React, { ReactElement } from 'react';
import styled from 'styled-components/macro';

type CustomFormElementTitleProps = {
    title: string;
    content?: ReactElement;
    tooltip?: string | ReactElement;
    className?: string;
    optional?: boolean;
    isRequired?: boolean;
    isWide?: boolean;
    scrollable?: boolean
};

const TooltipContent = (tooltip?: string | ReactElement) => {
    if (typeof tooltip === 'string') {
        return <div dangerouslySetInnerHTML={{ __html: tooltip || '' }} />;
    }
    return tooltip;
};

const Requried = styled.span`
    color: #ff4d4f;
    font-family: SimSong;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22.001px;
`;

const Title = styled.p`
    color: rgba(0, 0, 0, 0.85);
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 700;
    margin: 0px !important;
`;

export const CustomFormElementTitle = (props: CustomFormElementTitleProps) => {
    const { title, content, tooltip, className, optional, isRequired, isWide, scrollable } = props;
    const scrollableStyle = scrollable ? { overflow: 'auto', maxHeight: '400px' } : {};
    return (
        <div className="custom-form-element-title-multi">
            {isRequired && <Requried>*</Requried>}
            <Title>{title}</Title>
            {content}
            {!!tooltip && (
                <Tooltip
                    title={TooltipContent(tooltip)}
                    overlayClassName="tootip-overlay"
                    overlayInnerStyle={isWide ? { width: '600px', backgroundColor: '#262626', ...scrollableStyle } : { width: 'auto', backgroundColor: '#262626' }}
                    arrowPointAtCenter
                    color="#262626"
                >
                    <InfoCircleOutlined style={{ color: '#0066F5', height: '14px', width: '14px' }} />
                </Tooltip>
            )}
            {optional && <span className="optional" style={{ paddingBottom: 10 }}>(optional)</span>}
        </div>
    );
};
