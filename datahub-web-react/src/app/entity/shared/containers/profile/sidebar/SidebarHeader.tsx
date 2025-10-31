import { Typography } from 'antd';
import React from 'react';
import styled from 'styled-components';

const HeaderContainer = styled.div`
    min-height: 32px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    > .ant-typography {
        margin-bottom: 0;
    }
`;

const Title = styled(Typography.Text)`
    font-family: "Enterprise Sans VF" !important;
    color: #000000;
    line-height: 22px;
    font-family: "Graphik UHG";
    font-size: 14px;
    font-style: normal;
    font-weight: 900 !important;
`;

type Props = {
    title: string;
    titleComponent?: React.ReactNode;
    actions?: React.ReactNode;
    children?: React.ReactNode;
    className?: string;
};

export const SidebarHeader = ({ title, titleComponent, actions, children, className }: Props) => {
    return (
        <HeaderContainer>
            {titleComponent || <Title className={className}>{title}</Title>}
            {actions && <div>{actions}</div>}
            {children}
        </HeaderContainer>
    );
};
