import { Divider, Popover, Typography } from 'antd';
import React from 'react';
import styled from 'styled-components/macro';
import { LockOutlined } from '@ant-design/icons';

import {
    getLockInfo,
    getUnlockInfo,
    getDescriptionFromType,
    getNameFromType,
} from '@app/entity/shared/containers/profile/sidebar/Ownership/ownershipUtils';
import { useEntityData } from '../../../EntityContext';

import { CustomAvatar } from '@app/shared/avatar';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { Owner } from '@types';

const TextWrapper = styled.span<{ fontSize?: number }>`
    ${(props) => props.fontSize && `font-size: ${props.fontSize}px;`}
`;

const ContentWrapper = styled.span`
    display: flex;
    align-items: center;
`;

const ThinDivider = styled(Divider)`
    margin-top: 0px;
    margin-bottom: 16px;
`;

const FlexContainer = styled.div`
    display: flex;
    align-items: center;
`;

const NameContainer = styled.div`
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
    margin: 0 4px;
`;

const Name = styled.div`
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const LockIcon = styled(LockOutlined)`
    margin-left: 10px;
    flex-shrink: 0;
`;

interface Props {
    name: string;
    owner: Owner;
    hidePopOver?: boolean;
    pictureLink?: string;
    fontSize?: number;
}

export default function OwnerContent({ name, owner, hidePopOver, pictureLink, fontSize }: Props) {
    const { urn } = useEntityData();

    return (
        <ContentWrapper>
            {hidePopOver ? (
                <TextWrapper fontSize={fontSize}>{name}</TextWrapper>
            ) : (
                   <Popover
                        overlayStyle={{ maxWidth: '271px' }}
                        placement="left"
                        title={
                            <Typography.Text strong>
                                {owner && owner.type && getNameFromType(owner.type)}
                            </Typography.Text>
                        }
                        content={
                            <div>
                                {owner.metadataWriterAudit?.locked ? (
                                    <Typography.Paragraph type="secondary">
                                        <LockOutlined style={{ float: 'left', paddingRight: '8px' }} />
                                        {getLockInfo()}
                                    </Typography.Paragraph>
                                ) : (
                                    owner.metadataWriterAudit?.writer && ( <>
                                        <Typography.Paragraph type="secondary">
                                            {getUnlockInfo()} {owner.metadataWriterAudit?.writer}.
                                        </Typography.Paragraph>
                                        <ThinDivider /> </>
                                    )
                                )}

                                <Typography.Paragraph type="secondary">
                                    {owner && owner.type && getDescriptionFromType(owner.type)}
                                </Typography.Paragraph>
                            </div>
                        }
                    >
                        <FlexContainer>
                            <CustomAvatar name={name} photoUrl={pictureLink} useDefaultAvatar={false} />
                            <NameContainer>
                                {owner.metadataWriterAudit?.locked ? (
                                    <FlexContainer>
                                        <Name>{name}</Name>
                                        <LockIcon>
                                            <LockOutlined />
                                        </LockIcon>
                                    </FlexContainer>
                                ) : (
                                    name
                                )}
                            </NameContainer>
                        </FlexContainer>
                    </Popover>
            )}
        </ContentWrapper>
    );
}
