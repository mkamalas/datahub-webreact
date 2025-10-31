import { EditOutlined, ExpandAltOutlined } from '@ant-design/icons';
import { Button, Divider, Typography } from 'antd';
import queryString from 'query-string';
import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';

import { useEntityData, useRefetch, useRouteToTab } from '@app/entity/shared/EntityContext';
import { useGetAuthenticatedUser } from '../../../../useGetAuthenticatedUser';

import { AddLinkModal } from '@app/entity/shared/components/styled/AddLinkModal';
import { EmptyTab } from '@app/entity/shared/components/styled/EmptyTab';
import TabToolbar from '@app/entity/shared/components/styled/TabToolbar';
import { DescriptionEditor } from '@app/entity/shared/tabs/Documentation/components/DescriptionEditor';
import { DescriptionPreviewModal } from '@app/entity/shared/tabs/Documentation/components/DescriptionPreviewModal';
import { LinkList } from '@app/entity/shared/tabs/Documentation/components/LinkList';
import { Editor } from '@app/entity/shared/tabs/Documentation/components/editor/Editor';
import { EDITED_DESCRIPTIONS_CACHE_NAME } from '@app/entity/shared/utils';
import { EntityType } from '../../../../../types.generated';
import { CustomDisplayEditor } from './components/CustomDisplayEditor';
import { dataProductItempProps, dataAssetItempProps, isJsonString } from './../../../../dataforge/shared';
import AISparkleBlueIcon from '../../../../../images/AISparkleBlueIcon.svg';  // Optum customized line
import MarkdownViewer from '../../components/legacy/MarkdownViewer'; // Optum customized line
import ReactDOMServer from 'react-dom/server'; // Optum customized line

const DocumentationContainer = styled.div`
    margin: 0 32px;
    padding: 40px 0;
    max-width: calc(100% - 10px);
`;
// Optum Customized code starts
const InlineContainer = styled.div`
    display: flex;
    flex-direction: row;
    padding-left: 28px;
    align-items: flex-start;
    gap: 2px;
`;
const DescriptionText = styled(MarkdownViewer)`
    padding-right: 12px;
    display: block;
`;
// Optum Customized code ends

interface Props {
    hideLinksButton?: boolean;
}

export const DocumentationTab = ({ properties }: { properties?: Props }) => {
    const hideLinksButton = properties?.hideLinksButton;
    const { urn, entityData, entityType } = useEntityData();
    const refetch = useRefetch();
    let description = entityData?.editableProperties?.description || entityData?.properties?.description || '';

    if (entityType === EntityType.DataAsset || entityType === EntityType.DataProduct) {
        // @ts-ignore
        description = entityData?.properties?.originalDescription || '';
    }
    // Optum Customized code starts
    const anyEntityData = entityData as any;
    const fieldPredictedDescription = anyEntityData?.autoProposedDescription || "";
    const [isAISuggestedDesc, setisAISuggestedDsDesc] = React.useState(false);
    const [updatedDesc, setUpdatedDesc] = React.useState(description);


    useEffect(() => {
            if (entityType === 'DATASET' && description === "" && fieldPredictedDescription !== "" && fieldPredictedDescription !== description) {
                setUpdatedDesc(fieldPredictedDescription);
                setisAISuggestedDsDesc(true);
            }
            else {
                setisAISuggestedDsDesc(false);
                setUpdatedDesc(description);
            }
        }, [entityType, description, fieldPredictedDescription]);

           const displayDescriptionLabel =
                (isAISuggestedDesc === false)
                    ? description :
                    (ReactDOMServer.renderToStaticMarkup(
                        <InlineContainer><img src={AISparkleBlueIcon} alt='' style={{ width: '14px', height: '19px', gap: '8px' }} />
                            <div><b>AI Description:{'\u00A0'}</b>{updatedDesc}</div></InlineContainer>
                    ));
    // Optum Customized code ends


    const links = entityData?.institutionalMemory?.elements || [];
    const user = useGetAuthenticatedUser();
    const canEditDoc = entityData?.privileges?.canEditDoc;
    const localStorageDictionary = localStorage.getItem(EDITED_DESCRIPTIONS_CACHE_NAME);

    const isDataAsset = entityType === EntityType.DataAsset;
    const isDataProduct = entityType === EntityType.DataProduct;

    const routeToTab = useRouteToTab();
    const isEditing = queryString.parse(useLocation().search, { parseBooleans: true }).editing;
    const showModal = queryString.parse(useLocation().search, { parseBooleans: true }).modal;

    const isAdmin = user?.platformPrivileges.manageIngestion;
    let canEdit =
        canEditDoc ||
        isAdmin ||
        entityData?.privileges?.canManageChildren ||
        entityData?.privileges?.canManageEntity;
    // Disable editing documentation if entityType is Data Asset
    if (entityType === EntityType.DataAsset || entityType === EntityType.DataProduct) {
        canEdit = false;
    }

    useEffect(() => {
        const editedDescriptions = (localStorageDictionary && JSON.parse(localStorageDictionary)) || {};
        if (editedDescriptions.hasOwnProperty(urn)) {
            routeToTab({
                tabName: 'Documentation',
                tabParams: { editing: true, modal: !!showModal },
            });
        }
    }, [urn, routeToTab, showModal, localStorageDictionary]);

    const CustomEntityDocumentationStyle = { width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' };

    return isEditing && !showModal ? (
        <>
            <DescriptionEditor onComplete={() => routeToTab({ tabName: 'Documentation' })} isAISuggestedDesc={isAISuggestedDesc} /> {/*Optum customized line */}
        </>
    ) : (
        <>
            {description  || updatedDesc|| links.length ? ( // Optum Customized line
                <div style={((isDataAsset || isDataProduct) ? CustomEntityDocumentationStyle : {})}>
                {canEdit && (
                    <TabToolbar>
                        <div>
                            <Button
                                data-testid="edit-documentation-button"
                                type="text"
                                onClick={() =>
                                    routeToTab({ tabName: 'Documentation', tabParams: { editing: true } })
                                }
                            >
                                <EditOutlined /> Edit
                            </Button>
                            {!hideLinksButton && <AddLinkModal buttonProps={{ type: 'text' }} refetch={refetch} />}
                        </div>
                        <div>
                            <Button
                                type="text"
                                onClick={() =>
                                    routeToTab({
                                        tabName: 'Documentation',
                                        tabParams: { modal: true },
                                    })
                                }
                            >
                                <ExpandAltOutlined />
                            </Button>
                        </div>
                    </TabToolbar>
                        )}
                        <div style={{ minWidth: '950px', maxWidth: '100%' }}>
                            {description || updatedDesc ? ( // Optum Customized line
                                <div>
                                    {isJsonString(description || updatedDesc) && (isDataProduct || isDataAsset) ? ( //Optum customized line
                                        <DocumentationContainer>
                                            <CustomDisplayEditor
                                                itemProps={isDataProduct? dataProductItempProps : dataAssetItempProps}
                                                consolidatedValue={description || updatedDesc} // Optum customized line
                                            />
                                        </DocumentationContainer>
                                    ) : (
                                        // Optum customized line
                                        isAISuggestedDesc ? <DescriptionText source={displayDescriptionLabel} /> : <Editor content={description} readOnly />)}
                                </div>
                            ) : (
                                <DocumentationContainer>
                                    <Typography.Text type="secondary">No documentation added yet.</Typography.Text>
                                </DocumentationContainer>
                            )}
                            <Divider />
                            <DocumentationContainer>
                                {!hideLinksButton && <LinkList refetch={refetch} />}
                            </DocumentationContainer>
                    </div>
                </div>
            ) : (
                <EmptyTab tab="documentation">
                    {canEdit && (
                        <Button onClick={() => routeToTab({ tabName: 'Documentation', tabParams: { editing: true } })}>
                            <EditOutlined /> Add Documentation
                        </Button>
                    )}
                    {!hideLinksButton && <AddLinkModal refetch={refetch} />}
                </EmptyTab>
            )}
            {showModal && (
                <DescriptionPreviewModal
                    editMode={(isEditing && true) || false}
                    description={description || updatedDesc} // Optum customized line
                    onClose={() => {
                        routeToTab({ tabName: 'Documentation', tabParams: { editing: false } });
                    }}
                />
            )}
        </>
    );
};
