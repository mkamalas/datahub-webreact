import { SearchOutlined, CloseCircleFilled, ReloadOutlined } from '@ant-design/icons';
import { Alert, Form } from 'antd';
import React, { useContext } from 'react';
import styled from 'styled-components/macro';
import { Dataset, EntityType } from '../../../types.generated';
import { NewStyledButton, StyledLink } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import DataProductContext, { useEditedDataProduct, useFieldEditor } from '../productRegistration/ProductContext';
import '../productRegistration/ProductRegistrationPage.less';
import { DatasetSelectModal } from './DatasetSelectModal';
import { OwnershipTypeCheck } from '../shared';
import { useGetEntitiesOptimizedQuery } from '../../../graphql/hcpDataCatalog.generated';
import { includeSoftDeletedFilter } from '../../entity/shared/tabs/DataProduct/Datasets/Datasets';
import { UnionType } from '../../search/utils/constants';
import { EmbeddedListSearchSection } from './EmbeddedListSearchSection';

interface OnChangeHandler {
    (e): void;
}
type DatasetProps = {
    onChange?: OnChangeHandler;
    reviewPage?: boolean;
    onEdit?: any;
    isProductVersionEnabled?: boolean;
    hideSelect?: boolean;
    disabled?: any;
    isPublished?: boolean;
    setModalVisible?: any;
    modalVisible?: any;
    form?: any;
    showDeleteButton?: boolean;
    hideBulkActionsFlag?: boolean;
    bulkDeleteFlag?: boolean;
    datasetDcapDetails?: any[];
    dcapLoading?: boolean;
    refetchGlossaryTerms: () => void;
};

const SearchIcon = styled(SearchOutlined)`
    svg {
        height: 15px;
        width: 15px;
    }
`;

const StyledText = styled.span`
    color: var(--character-title-85, rgba(0, 0, 0, 0.85));
    font-family: 'Graphik UHG';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px; /* 157.143% */
`;

const NxtStyledButton = styled(NewStyledButton)`
    width: 145px;
    height: 32px;
    padding: 4px 15px;
    gap: 8px;
    border-radius: 360px;
    margin-top: 5px;
    boxshadow: 0px 2px 0px 0px #00000005;
    zindex: 1;
`;

const StyledDiv = styled.div`
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
    gap: 16px;
    width: 50%;
`;

const StyledForm = styled(Form)`
    display: flex;
    flex-direction: row;
    justify-content: space-between;
`;

export const ViewDatasetSelection = ({
    onChange,
    reviewPage,
    onEdit,
    isProductVersionEnabled,
    disabled,
    isPublished,
    setModalVisible,
    modalVisible,
    hideSelect,
    form,
    showDeleteButton,
    hideBulkActionsFlag,
    bulkDeleteFlag = false,
    datasetDcapDetails = [],
    dcapLoading = false,
    refetchGlossaryTerms,
}: DatasetProps): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const editors = {
        datasets: useFieldEditor('datasets'),
    };

    const { refetch: refetchInRefresh } = useGetEntitiesOptimizedQuery({
        variables: {
            urns: [],
        },
        skip: true,
    });
    const modifiedProduct = useEditedDataProduct();
    const datasetOwnerError =
        modifiedProduct?.datasets?.filter((ds) => {
            const parsedDS = JSON.parse(ds);
            if (parsedDS?.exists === true && parsedDS?.removed === false || parsedDS?.removed === undefined) {
                return !!parsedDS?.ownerError;
            }
            return false;
        }) || [];

    const sourceDeletedWarning =
        modifiedProduct?.datasets?.filter((ds) => {
            const parsedDS = JSON.parse(ds);
            if (parsedDS?.exists === false || parsedDS?.removed === true) {
                return !!parsedDS;
            }
            return false;
        }) || [];

    const { original, latestVersion, changes } = useContext(DataProductContext);
    const latestVersionDatasets = latestVersion?.datasets?.map((dataset) => JSON.parse(dataset)?.urn) || [];
    const originalDatasets = original?.datasets?.map((dataset) => JSON.parse(dataset)?.urn);
    const changesDatasets = changes?.datasets?.map((dataset) => JSON.parse(dataset)?.urn);
    const datasetsRemoved =
        latestVersionDatasets?.filter((dataset) =>
            changes?.hasOwnProperty('datasets')
                ? !changesDatasets?.includes(dataset)
                : !originalDatasets?.includes(dataset),
        ) || [];
    const datasetsAdded =
        (changes?.hasOwnProperty('datasets')
            ? changesDatasets?.filter((dataset) => !latestVersionDatasets?.includes(dataset))
            : originalDatasets?.filter((dataset) => !latestVersionDatasets?.includes(dataset))) || [];

    const newlyAddedDatasets = datasetsAdded.filter(dataset => !originalDatasets?.includes(dataset)) || [];

    const computeList = (
        newlyAddedDatasets: any[],
        datasetOwnerError: string[],
        sourceDeletedWarning: string[],
        datasetsRemoved: any[],
        pillCountMap: Map<string, number>,
        latestVersionDatasets: any[],
        originalDatasets: any[] | undefined,
    ) => {
    

        let unchangedCounter = 0;
        const diffMap = new Map<string, string>();
    
        newlyAddedDatasets.forEach((dataset) => {
            diffMap.set("Added-"+dataset, dataset);
        })
        pillCountMap.set("Added", newlyAddedDatasets.length);

        datasetOwnerError.forEach((dataset) => {
            diffMap.set("Missing Owners-"+JSON.parse(dataset)?.urn, JSON.parse(dataset)?.urn);
        })
        pillCountMap.set("Missing Owners", datasetOwnerError.length);

        sourceDeletedWarning.forEach((dataset) => {
            diffMap.set("Source Deleted-"+JSON.parse(dataset)?.urn, JSON.parse(dataset)?.urn);
        })
        pillCountMap.set("Source Deleted", sourceDeletedWarning.length);

        datasetsRemoved.forEach((dataset) => {
            diffMap.set("Removed-"+dataset, dataset);
        })
        pillCountMap.set("Removed", datasetsRemoved.length);
        
        // Tagging unchanged datasets with "Unchanged" key from the latest version datasets list
        if (latestVersionDatasets?.length > 0) {
            latestVersionDatasets.forEach((dataset) => {
                // Removing the dataset from the unchanged list if it is marked as removed or Source Deleted
                if (!diffMap.has("Removed-"+dataset) && !diffMap.has("Source Deleted-"+dataset)) {
                    unchangedCounter++;
                    diffMap.set("Unchanged-"+dataset, dataset);
                }
            })
        } else {
            // Tagging unchanged datasets with "Unchanged" key from the original datasets list
            originalDatasets?.forEach((dataset) => {
                if (!diffMap.has("Removed-"+dataset) && !diffMap.has("Source Deleted-"+dataset)) {
                    unchangedCounter++;
                    diffMap.set("Unchanged-"+dataset, dataset);
                }
            })
        }

        pillCountMap.set("Unchanged", unchangedCounter);
        return diffMap;
    };

    const pillCountMap = new Map<string, number>();
    const diffMap = computeList(latestVersionDatasets?.length > 0 ? datasetsAdded: (newlyAddedDatasets?.length > 0 ? newlyAddedDatasets : []), datasetOwnerError, sourceDeletedWarning, datasetsRemoved, pillCountMap, latestVersionDatasets, originalDatasets)

    const getCurrentUrns = () => {
        return (
            editors.datasets.current?.map((dataset) => {
                const datasetJSON = JSON.parse(dataset);
                return datasetJSON.urn;
            }) || []
        );
    };

    const refreshClick = async () => {
        if (refetchGlossaryTerms) {
            await refetchGlossaryTerms();
        }
        refetchInRefresh({
            urns: getCurrentUrns(),
        }).then((result) => {
            const changed =
                result.data.entities?.map((ds) => {
                    const datasetEntity = ds as Dataset;
                    const isSourceDeleted = datasetEntity?.exists === false || datasetEntity?.status?.removed === true;
                    return JSON.stringify(
                        {
                            platform: datasetEntity?.platform?.urn || '',
                            platformInstanceUrn: datasetEntity?.dataPlatformInstance?.urn || '',
                            platformInstance: datasetEntity?.dataPlatformInstance?.instanceId,
                            type: EntityType.Dataset,
                            urn: datasetEntity?.urn || '',
                            displayName: datasetEntity
                                ? entityRegistry.getDisplayName(EntityType.Dataset, datasetEntity)
                                : '',
                            technicalName: datasetEntity ? datasetEntity?.properties?.name || datasetEntity?.name : '',
                            ownerError: isSourceDeleted
                                ? ''
                                : OwnershipTypeCheck(datasetEntity?.ownership?.owners?.map((r) => r.type)) || '',
                            removed: datasetEntity ? datasetEntity?.status?.removed : false,
                            exists: datasetEntity ? datasetEntity?.exists : true,
                            meshCertificationInScope: datasetEntity?.dataPlatformInstance?.properties?.meshCertificationInScope || false,
                        } || '',
                    );
                }) || [];
            editors.datasets.updateField(changed);
        });
    };

    const mergeDatasets = (originalDatasets: any[] | undefined, datasetsRemoved: any[]): any[] => {
        // Create a new array that combines both originalDatasets and datasetsRemoved
        if (!originalDatasets) {
            return [];
        }
        const mergedDatasets = [...originalDatasets, ...datasetsRemoved];
        return mergedDatasets;
    };

    const MissingOwnersMessage = () => {
        return (
            <StyledText>
                Some of the selected datasets are missing owners (indicated by the &nbsp;
                <CloseCircleFilled style={{ color: 'red', verticalAlign: 'middle' }} />
                &nbsp;). Each dataset is required to have a Technical Owner or Technical Steward and a Business Owner.
                You should contact the current dataset owners for help in adding or finding owners, or seek guidance
                from the owners listed on the relevant Account ID in &nbsp;
                <StyledLink to={{ pathname: 'https://console.hcp.uhg.com/account-manager' }} target="_blank">
                    Account Manager
                </StyledLink>
                . If owners have been assigned to the datasets, you can refresh the table to clear this warning message.
            </StyledText>
        );
    };
    
    const mergedOriginalDatasets = mergeDatasets(originalDatasets, datasetsRemoved)
    const mergedChangesDatasets = mergeDatasets(changesDatasets, datasetsRemoved)

    return (
        <div style={{ paddingRight: '20px', width: '100%' }}>
            {sourceDeletedWarning?.length > 0 && (
                <Alert
                    message="Datasets marked “Source Deleted” were deleted at the source. It’s recommended to remove those datasets."
                    type="warning"
                    showIcon
                    closable
                />
            )}
            {datasetOwnerError.length > 0 && (
                <Alert
                    type="error"
                    message={<MissingOwnersMessage />}
                    banner
                    style={sourceDeletedWarning?.length > 0 ? { marginTop: '10px' } : {}}
                />
            )}
            <StyledForm layout="vertical">  
                <StyledDiv>
                    {!hideSelect && (
                        <DatasetSelectModal
                            disabled={disabled}
                            isPublished={isPublished}
                            isProductVersionEnabled={isProductVersionEnabled}
                            selectedDataSets={editors.datasets.current}
                            value=""
                            setModalVisible={setModalVisible}
                            modalVisible={modalVisible}
                            isAssetType={false}
                            isProductType={false}
                            onSelectionUpdate={(newDataset: string[]) => {
                                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                                // @ts-ignore
                                editors.datasets.updateField([...newDataset]);
                                form.setFields([
                                    {
                                        name: 'datasets',
                                        errors: [''],
                                    },
                                ]);
                            }}
                        />
                    )}
                    <NxtStyledButton isPrimary={false} baseColor="#0066F5" onClick={refreshClick}>
                        <span style={{ fontWeight: 700 }}>
                            <ReloadOutlined style={{ fontSize: '14px' }} />
                            &nbsp; Refresh Table
                        </span>
                    </NxtStyledButton>
                </StyledDiv>
            </StyledForm>
                <EmbeddedListSearchSection
                    fixedFilters={{
                        unionType: UnionType.AND,
                        filters: [{
                            field: 'urn',
                            values: reviewPage ? mergedChangesDatasets?.length > 0 ? mergedChangesDatasets : mergedOriginalDatasets : changesDatasets || originalDatasets,
                        }
                    ],
                    }}
                    emptySearchQuery="*"
                    placeholderText="Search in Datasets..."
                    includeSoftDeletedFilter={includeSoftDeletedFilter} 
                    showDeleteButton={showDeleteButton}
                    hideBulkActionsFlag={hideBulkActionsFlag}
                    bulkDeleteFlag={bulkDeleteFlag}
                    diffMap={diffMap}
                    pillCountMap={pillCountMap}
                    onEdit={onEdit}
                    showEditBtn={reviewPage}
                    datasetDcapDetails={datasetDcapDetails}
                    dcapLoading={dcapLoading}
                />            
        </div>
    );
};
