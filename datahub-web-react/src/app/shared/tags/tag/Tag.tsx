import { Popover, Typography, message, Modal } from 'antd';
import React, { useState } from 'react';
import Highlight from 'react-highlighter';
import { LockOutlined } from '@ant-design/icons';
import { useEntityData } from '@app/entity/shared/EntityContext';
import styled from 'styled-components';

import { StyledTag } from '@app/entity/shared/components/styled/StyledTag';
import { HoverEntityTooltip } from '@app/recommendations/renderer/component/HoverEntityTooltip';
import { useHasMatchedFieldByUrn } from '@app/search/context/SearchResultContext';
import { TagProfileDrawer } from '@app/shared/tags/TagProfileDrawer';
import { ThinDivider } from '@app/dataforge/shared';
import { getLockInfo, getUnlockInfo } from '@app/entity/shared/containers/profile/sidebar/Ownership/ownershipUtils';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { useRemoveTagMutation } from '@graphql/mutations.generated';
import { EntityType, SubResourceType, TagAssociation } from '@types';

const TagLink = styled.span`
    display: inline-block;
    margin-bottom: 8px;
`;

const highlightMatchStyle = { background: '#ffe58f', padding: '0' };

interface Props {
    tag: TagAssociation;
    entityUrn?: string;
    entitySubresource?: string;
    canRemove?: boolean;
    readOnly?: boolean;
    highlightText?: string;
    onOpenModal?: () => void;
    refetch?: () => Promise<any>;
    fontSize?: number;
}

export default function Tag({
    tag,
    entityUrn,
    entitySubresource,
    canRemove,
    readOnly,
    highlightText,
    onOpenModal,
    refetch,
    fontSize,
}: Props) {
    const entityRegistry = useEntityRegistry();
    const { urn } = useEntityData();
    const [removeTagMutation] = useRemoveTagMutation();
    const highlightTag = useHasMatchedFieldByUrn(tag.tag.urn, 'tags');

    const [tagProfileDrawerVisible, setTagProfileDrawerVisible] = useState(false);
    const [addTagUrn, setAddTagUrn] = useState('');

    const showTagProfileDrawer = (urn: string) => {
        if (!readOnly) {
            setTagProfileDrawerVisible(true);
            setAddTagUrn(urn);
        }
    };

    const closeTagProfileDrawer = () => {
        setTagProfileDrawerVisible(false);
    };

    const removeTag = (tagAssociationToRemove: TagAssociation) => {
        const tagToRemove = tagAssociationToRemove.tag;
        onOpenModal?.();
        Modal.confirm({
            title: `Do you want to remove ${tagToRemove?.name} tag?`,
            content: `Are you sure you want to remove the ${tagToRemove?.name} tag?`,
            onOk() {
                if (tagAssociationToRemove.associatedUrn || entityUrn) {
                    removeTagMutation({
                        variables: {
                            input: {
                                tagUrn: tagToRemove.urn,
                                resourceUrn: tagAssociationToRemove.associatedUrn || entityUrn || '',
                                subResource: entitySubresource,
                                subResourceType: entitySubresource ? SubResourceType.DatasetField : null,
                            },
                        },
                    })
                        .then(({ errors }) => {
                            if (!errors) {
                                message.success({ content: 'Removed Tag!', duration: 2 });
                            }
                        })
                        .then(refetch)
                        .catch((e) => {
                            message.destroy();
                            message.error({ content: `Failed to remove tag: \n ${e.message || ''}`, duration: 3 });
                        });
                }
            },
            onCancel() {},
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };

    const displayName = entityRegistry.getDisplayName(EntityType.Tag, tag.tag);

    return (
        <>
            {entityUrn?.startsWith('urn:li:dataset') || urn?.startsWith('urn:li:dataAsset') ? (
                    <Popover
                        overlayStyle={{ maxWidth: '271px' }}
                        placement="left"
                        title={<Typography.Text strong>{tag.tag.name}</Typography.Text>}
                        content={
                            <div>
                                {tag.metadataWriterAudit?.locked ? (
                                    <Typography.Paragraph type="secondary">
                                        <LockOutlined style={{ float: 'left', paddingRight: '8px' }} />
                                        {getLockInfo()}
                                    </Typography.Paragraph>
                                ) : (
                                    <Typography.Paragraph type="secondary">
                                        {getUnlockInfo()} {tag.metadataWriterAudit?.writer}.
                                    </Typography.Paragraph>
                                )}
                                <ThinDivider />
                                <Typography.Paragraph type="secondary">{tag?.tag?.description}</Typography.Paragraph>
                            </div>
                        }
                    >
                        <TagLink data-testid={`tag-${displayName}`}>
                            <StyledTag
                                style={{ cursor: 'pointer' }}
                                onClick={() => showTagProfileDrawer(tag?.tag?.urn)}
                                $colorHash={tag?.tag?.urn}
                                $color={tag?.tag?.properties?.colorHex}
                                closable={canRemove && !readOnly}
                                onClose={(e) => {
                                    e.preventDefault();
                                    removeTag(tag);
                                }}
                            >
                                <Highlight style={{ marginLeft: 0 }} matchStyle={highlightMatchStyle} search={highlightText}>
                                    {displayName}
                                </Highlight>
                                {tag.metadataWriterAudit?.locked && (
                                    <LockOutlined style={{ float: 'right', paddingTop: '3px' }} />
                                )}
                            </StyledTag>
                        </TagLink>
                    </Popover>
            ) : (
            <HoverEntityTooltip entity={tag.tag}>
                <TagLink data-testid={`tag-${displayName}`}>
                    <StyledTag
                        style={{ cursor: 'pointer' }}
                        onClick={() => showTagProfileDrawer(tag?.tag?.urn)}
                        $colorHash={tag?.tag?.urn}
                        $color={tag?.tag?.properties?.colorHex}
                        closable={canRemove && !readOnly}
                        onClose={(e) => {
                            e.preventDefault();
                            removeTag(tag);
                        }}
                        fontSize={fontSize}
                        highlightTag={highlightTag}
                    >
                        <Highlight
                            style={{ marginLeft: 0, fontSize }}
                            matchStyle={highlightMatchStyle}
                            search={highlightText}
                        >
                            {displayName}
                        </Highlight>
                    </StyledTag>
                </TagLink>
            </HoverEntityTooltip>
            )}
            {tagProfileDrawerVisible && (
                <TagProfileDrawer
                    closeTagProfileDrawer={closeTagProfileDrawer}
                    tagProfileDrawerVisible={tagProfileDrawerVisible}
                    urn={addTagUrn}
                />
            )}
        </>
    );
}
