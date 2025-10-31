import { ShareAltOutlined } from '@ant-design/icons';
import { Button, Dropdown } from 'antd';
import React from 'react';
import styled from 'styled-components';

import useShareButtonMenu from '@app/shared/share/useShareButtonMenu';

import { EntityType } from '@types';

interface ShareButtonProps {
    urn: string;
    entityType: EntityType;
    subType?: string | null;
    name?: string | null;
}

const StyledButton = styled(Button)`
    border-radius: 360px !important;
    color: #0066F5 !important;
    border-color: #0066F5 !important;
    background-color: #fff !important;
    gap: 0px !important;
    padding: 4px 15px !important;
    display: flex;
    justify-content: center;
    align-items: center;
    font-family: "Enterprise Sans VF";
`;

const StyledShareIcon = styled(ShareAltOutlined)`
    font-size: 14px;
`;

export default function ShareButton({ urn, entityType, subType, name }: ShareButtonProps) {
    const items = useShareButtonMenu({ urn, entityType, subType, name });

    return (
        <Dropdown trigger={['click']} menu={items}>
            <StyledButton>
                <StyledShareIcon />
                Share
            </StyledButton>
        </Dropdown>
    );
}
