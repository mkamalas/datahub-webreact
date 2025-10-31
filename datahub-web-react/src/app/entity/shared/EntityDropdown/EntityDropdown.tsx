import {
    CopyOutlined,
    DeleteOutlined,
    ExclamationCircleOutlined,
    FolderAddOutlined,
    FolderOpenOutlined,
    LinkOutlined,
    MoreOutlined,
    PlusOutlined,
} from '@ant-design/icons';
import { Alert, Dropdown, Menu, Tooltip, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { Redirect, useHistory } from 'react-router';
import styled from 'styled-components';
import { Buffer } from "buffer";

import { useUserContext } from '@app/context/useUserContext';
import CreateGlossaryEntityModal from '@app/entity/shared/EntityDropdown/CreateGlossaryEntityModal';
import MoveDomainModal from '@app/entity/shared/EntityDropdown/MoveDomainModal';
import MoveGlossaryEntityModal from '@app/entity/shared/EntityDropdown/MoveGlossaryEntityModal';
import { UpdateDeprecationModal } from '@app/entity/shared/EntityDropdown/UpdateDeprecationModal';
import useDeleteEntity from '@app/entity/shared/EntityDropdown/useDeleteEntity';
import {
    isDeleteDisabled,
    isMoveDisabled,
    shouldDisplayChildDeletionWarning,
} from '@app/entity/shared/EntityDropdown/utils';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import { getEntityPath } from '@app/entity/shared/containers/profile/utils';
import { useIsSeparateSiblingsMode } from '@app/entity/shared/siblingUtils';
import { AddIncidentModal } from '@app/entity/shared/tabs/Incident/components/AddIncidentModal';
import { getEntityProfileDeleteRedirectPath } from '@app/shared/deleteUtils';
import { GlossaryUploadModal } from '../../../dataforge/pages/GlossaryUploadModal';
import { useExportGlossaryNodeQuery } from '../../../../graphql/exportGlossaryNode.generated';

import { useIsNestedDomainsEnabled } from '@app/useAppConfig';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { useUpdateDeprecationMutation } from '@graphql/mutations.generated';
import { EntityType } from '@types';

export enum EntityMenuItems {
    COPY_URL,
    UPDATE_DEPRECATION,
    ADD_TERM,
    ADD_TERM_GROUP,
    DELETE,
    MOVE,
    BULK_IMPORT_TERMS,
    EXPORT_GLOSSARY_TERMS,
    CLONE,
    RAISE_INCIDENT,
}

export const MenuIcon = styled(MoreOutlined)<{ fontSize?: number }>`
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: ${(props) => props.fontSize || '24'}px;
    height: 32px;
    margin-left: 5px;
`;

const MenuItem = styled.div`
    font-size: 12px;
    padding: 0 4px;
    color: #262626;
`;

const StyledMenuItem = styled(Menu.Item)<{ disabled: boolean }>`
    &&&& {
        background-color: transparent;
    }
    ${(props) =>
        props.disabled
            ? `
            ${MenuItem} {
                color: ${ANTD_GRAY[7]};
            }
    `
            : ''}
`;

interface Options {
    hideDeleteMessage?: boolean;
    skipDeleteWait?: boolean;
}

interface Props {
    urn: string;
    entityType: EntityType;
    entityData?: any;
    menuItems: Set<EntityMenuItems>;
    size?: number;
    options?: Options;
    refetchForEntity?: () => void;
    refetchForTerms?: () => void;
    refetchForNodes?: () => void;
    onDeleteEntity?: () => void;
}

function EntityDropdown(props: Props) {
    const history = useHistory();

    const {
        urn,
        entityData,
        entityType,
        menuItems,
        refetchForEntity,
        refetchForTerms,
        refetchForNodes,
        onDeleteEntity: onDelete,
        size,
        options,
    } = props;

    const me = useUserContext();
    const entityRegistry = useEntityRegistry();
    const [updateDeprecation] = useUpdateDeprecationMutation();
    const isHideSiblingMode = useIsSeparateSiblingsMode();
    const isNestedDomainsEnabled = useIsNestedDomainsEnabled();
    const { onDeleteEntity, hasBeenDeleted } = useDeleteEntity(
        urn,
        entityType,
        entityData,
        onDelete,
        options?.hideDeleteMessage,
        options?.skipDeleteWait,
    );

    const [isCreateTermModalVisible, setIsCreateTermModalVisible] = useState(false);
    const [isCreateNodeModalVisible, setIsCreateNodeModalVisible] = useState(false);
    const [isCloneEntityModalVisible, setIsCloneEntityModalVisible] = useState<boolean>(false);
    const [isDeprecationModalVisible, setIsDeprecationModalVisible] = useState(false);
    const [isMoveModalVisible, setIsMoveModalVisible] = useState(false);
    const [isUploadModalVisible, setUploadModalVisible] = useState(false);
    const [curTimeKey, setCurTimeKey] = useState('');
    const [uploadModalTitle, setUploadModalTitle] = useState('');
    const [uploadType, setUploadType] = useState('');
    const [parentTermGroup, setParentTermGroup] = useState('');
    const [exportGlossaryTerms, setExportGlossaryTerms] = useState(false);

    const exportGlossaryHeader = [
        'term_owners',
        'term_name',
        'term_definition',
        'term_source',
        'term_source_ref',
        'term_source_url',
        'properties',
    ];
    const [isRaiseIncidentModalVisible, setIsRaiseIncidentModalVisible] = useState(false);

    const handleUpdateDeprecation = async (deprecatedStatus: boolean) => {
        message.loading({ content: 'Updating...' });
        try {
            await updateDeprecation({
                variables: {
                    input: {
                        urn,
                        deprecated: deprecatedStatus,
                        note: '',
                        decommissionTime: null,
                    },
                },
            });
            message.destroy();
            message.success({ content: 'Deprecation Updated', duration: 2 });
        } catch (e: unknown) {
            message.destroy();
            if (e instanceof Error) {
                message.error({ content: `Failed to update Deprecation: \n ${e.message || ''}`, duration: 2 });
            }
        }
        refetchForEntity?.();
    };

    const pageUrl = window.location.href;
    const isGlossaryEntity = entityType === EntityType.GlossaryNode || entityType === EntityType.GlossaryTerm;
    const isDomainEntity = entityType === EntityType.Domain;
    const entityHasChildren = !!entityData?.children?.total;
    const canManageGlossaryEntity = !!entityData?.privileges?.canManageEntity;
    const canCreateGlossaryEntity = !!entityData?.privileges?.canManageChildren;
    const canDeleteGlossaryEntity = !entityHasChildren && canManageGlossaryEntity;
    const [exportError, setExportError] = useState(false);
    const isDomainMoveHidden = !isNestedDomainsEnabled && isDomainEntity;

    /**
     * A default path to redirect to if the entity is deleted.
     */
    const deleteRedirectPath = getEntityProfileDeleteRedirectPath(entityType, entityData);

    const showBulkImport = (type: string) => {
        let titleText = '';
        switch (type) {
            case 'terms':
                titleText = 'Glossary Terms';
                break;
            default:
                break;
        }
        setUploadModalTitle(`Bulk Import ${titleText}`);
        setUploadType(type);
        setCurTimeKey(JSON.stringify(new Date().getTime() / 1000));
        setParentTermGroup(entityData?.name);
        setUploadModalVisible(true);
    };

    const { data, loading, error } = useExportGlossaryNodeQuery({
        variables: {
            urn,
        },
        skip: !exportGlossaryTerms,
    });

    useEffect(() => {
        if (!exportGlossaryTerms) {
            return;
        }
        if (error) {
            setExportGlossaryTerms(false);
            setExportError(true);
            return;
        }
        if (exportGlossaryTerms && !loading && !error && data) {
            const bufferData = new Buffer(encodeURIComponent(createCsvContents(data)));
            const elemx = window.document.createElement('a');
            elemx.href = `data:text/csv; charset=utf-8,${  bufferData}`;
            const arr = urn.split(':');
            const fileName = arr[arr.length - 1];
            elemx.download = fileName.concat('.csv');
            elemx.style.display = 'none';
            document.body.appendChild(elemx);
            elemx.click();
            document.body.removeChild(elemx);
            setExportGlossaryTerms(false);
        }
    }, [exportGlossaryTerms, error, loading]);

    const onExportGlossaryTerms = () => {
        setExportGlossaryTerms(true);
    };

    if (exportError) {
        return <Alert type="error" message={error?.message || 'Failed to export an glossary terms'} />;
    }

    function createCsvContents(data): string {
        let contents = `${String(exportGlossaryHeader)}\n`;
        data?.glossaryNode?.relationships?.relationships.forEach((row) => {
            const properties = row.entity?.properties;
            const term_owners: string[] = [];
            if (row.entity?.ownership) {
                const owners = row.entity?.ownership.owners || [];
                owners.forEach((owner) => {
                    if (owner.owner.__typename === 'CorpUser') {
                        term_owners.push(`${owner.owner.username}:${owner.type}`);
                    }
                    if (owner.owner.__typename === 'CorpGroup') {
                        term_owners.push(`${owner.owner.name}:${owner.type}`);
                    }
                });
            }
            if (properties) {
                contents = contents.concat(`"${String(term_owners)}",`);
                contents = contents.concat(`"${properties.name.replace(/"/g, '""') || ''}",`);
                contents = contents.concat(`"${properties.description.replace(/"/g, '""') || ''}",`);
                contents = contents.concat(`"${properties.termSource || ''}",`);
                contents = contents.concat(`"${properties.sourceRef || ''}",`);
                contents = contents.concat(`"${properties.sourceUrl || ''}",`);
                const term_properties: string[] = [];
                if (properties.customProperties) {
                    properties.customProperties.forEach((prop) => {
                        term_properties.push(`${prop.key}:${prop.value}`);
                    });
                }
                contents = contents.concat(`"${String(term_properties)}"\n`);
            }
        });
        return contents;
    }

    const items = [
        menuItems.has(EntityMenuItems.COPY_URL) && navigator.clipboard
            ? {
                  key: 0,
                  label: (
                      <MenuItem
                          onClick={() => {
                              navigator.clipboard.writeText(pageUrl);
                              message.info('Copied URL!', 1.2);
                          }}
                      >
                          <LinkOutlined /> &nbsp; Copy Url
                      </MenuItem>
                  ),
              }
            : null,
        menuItems.has(EntityMenuItems.UPDATE_DEPRECATION)
            ? {
                  key: 1,
                  label: !entityData?.deprecation?.deprecated ? (
                      <MenuItem onClick={() => setIsDeprecationModalVisible(true)}>
                          <ExclamationCircleOutlined /> &nbsp; Mark as deprecated
                      </MenuItem>
                  ) : (
                      <MenuItem onClick={() => handleUpdateDeprecation(false)}>
                          <ExclamationCircleOutlined /> &nbsp; Mark as un-deprecated
                      </MenuItem>
                  ),
              }
            : null,
        menuItems.has(EntityMenuItems.ADD_TERM)
            ? {
                  key: 2,
                  label: (
                      <StyledMenuItem
                          data-testid="entity-menu-add-term-button"
                          key="2"
                          disabled={!canCreateGlossaryEntity}
                          onClick={() => setIsCreateTermModalVisible(true)}
                      >
                          <MenuItem>
                              <PlusOutlined /> &nbsp;Add Term
                          </MenuItem>
                      </StyledMenuItem>
                  ),
              }
            : null,
        menuItems.has(EntityMenuItems.ADD_TERM_GROUP)
            ? {
                  key: 3,
                  label: (
                      <StyledMenuItem
                          key="3"
                          disabled={!canCreateGlossaryEntity}
                          onClick={() => setIsCreateNodeModalVisible(true)}
                      >
                          <MenuItem>
                              <FolderAddOutlined /> &nbsp;Add Term Group
                          </MenuItem>
                      </StyledMenuItem>
                  ),
              }
            : null,
        !isDomainMoveHidden && menuItems.has(EntityMenuItems.MOVE)
            ? {
                  key: 4,
                  label: (
                      <StyledMenuItem
                          data-testid="entity-menu-move-button"
                          key="4"
                          disabled={isMoveDisabled(entityType, entityData, me.platformPrivileges)}
                          onClick={() => setIsMoveModalVisible(true)}
                      >
                          <MenuItem>
                              <FolderOpenOutlined /> &nbsp;Move
                          </MenuItem>
                      </StyledMenuItem>
                  ),
              }
            : null,
        menuItems.has(EntityMenuItems.DELETE)
            ? {
                  key: 5,
                  label: (
                      <StyledMenuItem
                          key="5"
                                disabled={(isGlossaryEntity && !canDeleteGlossaryEntity) || isDeleteDisabled(entityType, entityData, me.platformPrivileges)}
                          onClick={onDeleteEntity}
                      >
                          <Tooltip
                              title={
                                  shouldDisplayChildDeletionWarning(entityType, entityData, me.platformPrivileges)
                                      ? `Can't delete ${entityRegistry.getEntityName(entityType)} with ${
                                            isDomainEntity ? 'sub-domain' : 'child'
                                        } entities.`
                                      : undefined
                              }
                          >
                              <MenuItem data-testid="entity-menu-delete-button">
                                  <DeleteOutlined /> &nbsp;Delete
                              </MenuItem>
                          </Tooltip>
                      </StyledMenuItem>
                  ),
              }
            : null,
        menuItems.has(EntityMenuItems.BULK_IMPORT_TERMS)
            ? {
                    key: 6,
                    label: (
                        <StyledMenuItem
                            key="6"
                            disabled={!canCreateGlossaryEntity}
                            onClick={() => showBulkImport('terms')}
                        >
                            <MenuItem>
                                <FolderAddOutlined /> &nbsp;Bulk Import Terms
                            </MenuItem>
                        </StyledMenuItem>
                    ),
                }
            : null,
        menuItems.has(EntityMenuItems.EXPORT_GLOSSARY_TERMS)
            ? {
                    key: 7,
                    label: (
                        <StyledMenuItem key="7" disabled={false} onClick={() => onExportGlossaryTerms()}>
                            <MenuItem>
                                <FolderAddOutlined /> &nbsp;Export Glossary Terms
                            </MenuItem>
                        </StyledMenuItem>
                    ),
                }
            : null,
        menuItems.has(EntityMenuItems.CLONE)
            ? {
                  key: 8,
                  label: (
                      <StyledMenuItem
                          key="8"
                          disabled={!entityData?.privileges?.canManageEntity}
                          onClick={() => setIsCloneEntityModalVisible(true)}
                      >
                          <MenuItem>
                              <CopyOutlined /> &nbsp;Clone
                          </MenuItem>
                      </StyledMenuItem>
                  ),
              }
            : null,
    ];

    return (
        <>
            <Dropdown menu={{ items }} trigger={['click']}>
                <MenuIcon data-testid="entity-header-dropdown" fontSize={size} />
            </Dropdown>
            {isCreateTermModalVisible && (
                <CreateGlossaryEntityModal
                    entityType={EntityType.GlossaryTerm}
                    onClose={() => setIsCreateTermModalVisible(false)}
                    refetchData={refetchForTerms}
                />
            )}
            {isCreateNodeModalVisible && (
                <CreateGlossaryEntityModal
                    entityType={EntityType.GlossaryNode}
                    onClose={() => setIsCreateNodeModalVisible(false)}
                    refetchData={refetchForNodes}
                />
            )}
            {isCloneEntityModalVisible && (
                <CreateGlossaryEntityModal
                    entityType={entityType}
                    onClose={() => setIsCloneEntityModalVisible(false)}
                    refetchData={entityType === EntityType.GlossaryTerm ? refetchForTerms : refetchForNodes}
                    isCloning
                />
            )}
            {isDeprecationModalVisible && (
                <UpdateDeprecationModal
                    urns={[urn]}
                    onClose={() => setIsDeprecationModalVisible(false)}
                    refetch={refetchForEntity}
                />
            )}
            {isMoveModalVisible && isGlossaryEntity && (
                <MoveGlossaryEntityModal onClose={() => setIsMoveModalVisible(false)} />
            )}
            {isMoveModalVisible && isDomainEntity && <MoveDomainModal onClose={() => setIsMoveModalVisible(false)} />}
            {hasBeenDeleted && !onDelete && deleteRedirectPath && <Redirect to={deleteRedirectPath} />}

            <GlossaryUploadModal
                urn={urn}
                modalTitle={uploadModalTitle}
                type={uploadType}
                parentTermGroup={parentTermGroup}
                modalOkText="Upload"
                modalCancelText="Cancel"
                modalVisible={isUploadModalVisible}
                hidden={false}
                key={curTimeKey}
            />
            {isRaiseIncidentModalVisible && (
                <AddIncidentModal
                    open={isRaiseIncidentModalVisible}
                    onClose={() => setIsRaiseIncidentModalVisible(false)}
                    refetch={
                        (() => {
                            refetchForEntity?.();
                            history.push(
                                `${getEntityPath(
                                    entityType,
                                    urn,
                                    entityRegistry,
                                    false,
                                    isHideSiblingMode,
                                    'Incidents',
                                )}`,
                            );
                        }) as any
                    }
                />
            )}
        </>
    );
}

export default EntityDropdown;
