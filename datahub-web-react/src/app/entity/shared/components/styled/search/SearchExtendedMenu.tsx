import React, { useEffect , useState } from 'react';
import { Button, Dropdown, Menu  } from 'antd';
import { FormOutlined, MoreOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import { AndFilterInput , EntityType } from '../../../../../../types.generated';
import DownloadAsCsvButton from '@app/entity/shared/components/styled/search/DownloadAsCsvButton';
import { useDownloadAsCsvContext } from '../../../../../../providers/DownloadCsvContext';
import { DownloadSearchResultsInput, DownloadSearchResults } from '../../../../../search/utils/types';
import { useGetOwnedDatasetCountForUserQuery } from '../../../../../../graphql/dataset.generated';
import { useGetUserGroupsQuery } from '../../../../../../graphql/user.generated';
import { useUserContext } from '../../../../../context/useUserContext';
import { useEntityData } from '../../../EntityContext';
import { UploadCSVFileButton } from '../UploadCSV/UploadCSVFileButton';
import { ANTD_GRAY } from '../../../constants';
import { useGetAuthenticatedUser } from '../../../../../useGetAuthenticatedUser';

const MenuIcon = styled(MoreOutlined)<{ fontSize?: number }>`
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: ${(props) => props.fontSize || '24'}px;
    height: 32px;
    margin-left: 5px;
`;

const SelectButton = styled(Button)`
    font-weight: normal;
    font-family: 'Arial';
    font-size: 14px;
    color: #000000;
    padding: 5.5px 12px;
`;

const StyledMenu = styled(Menu)`
    border: 1px solid ${ANTD_GRAY[3]};
    border-radius: 2px;
    width: 140px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 4px 0px 4px 0px;
`;

const StyledMenuItem = styled(Menu.Item)`
    padding: 0px;
    width: 100%;
`;

type Props = {
    filters: AndFilterInput[];
    query: string;
    viewUrn?: string;
    totalResults?: number;
    downloadSearchResults: (input: DownloadSearchResultsInput) => Promise<DownloadSearchResults | null | undefined>;
    setShowSelectMode?: (showSelectMode: boolean) => any;
    isGlobal?: boolean;
};

// currently only contains Download As Csv but will be extended to contain other actions as well
export default function SearchExtendedMenu({
    downloadSearchResults,
    filters,
    query,
    viewUrn,
    totalResults,
    setShowSelectMode,
    isGlobal,
}: Props) {
    const { isDownloadingCsv, isParentContainer, setShowDownloadAsCsvModal, setOrFilters, setQuery, setViewUrn, setTotalResults, setIsGlobal, setIsParentContainer } =
        useDownloadAsCsvContext();
    const user = useGetAuthenticatedUser();
    const [enableUpload, setEnableUpload] = useState(false);
    const loggedUser = useUserContext();
    const isAdmin = user?.platformPrivileges?.manageIngestion || false;
    const isUploadPermissionEnabled =
        ((user && user?.platformPrivileges?.enableBusinessMetadataEnrichmentFromUI) || isAdmin) || false;
    const isLineagePermissionEnabled = (user && user?.platformPrivileges?.enableLineageEnrichmentFromUI || isAdmin) || false;
    const isJoinPermissionEnabled = (user && user?.platformPrivileges?.enableJoinEnrichmentFromUI || isAdmin) || false;
    const { urn, entityType } = useEntityData();

    // Get User Groups for the logged In User
    const { loading: userGroupsLoading, data: userGroupsData } = useGetUserGroupsQuery({
        variables: {
            urn: loggedUser?.urn || '',
            start: 0,
            count: 100,
        },
        skip: !isUploadPermissionEnabled || isParentContainer || entityType !== EntityType.Container,
    });

    // Store the user groups in an array
    const userGroups =
        userGroupsData?.corpUser?.relationships?.relationships?.map((relationship) => {
            return relationship.entity ? relationship.entity.urn : '';
        }) || [];

    // Filter to get the count of datasets owned by the user
    const orFilters = [
        {
            field: 'owners',
            values: [loggedUser?.urn, ...userGroups],
        },
        {
            field: 'container',
            values: [urn],
        },
    ];

    // Trigger the graphql query to authorize User
    const { data: ownedDatasetCountOfContainer } = useGetOwnedDatasetCountForUserQuery({
        variables: {
            input: {
                type: EntityType.Dataset,
                query: '',
                orFilters: [
                    {
                        and: orFilters,
                    },
                ],
            },
        },
        skip:
            !isUploadPermissionEnabled || isParentContainer || userGroupsLoading || entityType !== EntityType.Container,
    });

    const { data: datasetCountOfContainer } = useGetOwnedDatasetCountForUserQuery({
        variables: {
            input: {
                type: EntityType.Dataset,
                query: '',
                 orFilters: [{
                         and: [{
                                field: 'container',
                                values: [urn],
                            },
                        ],
                    },
                ],
            },
        },
        skip: entityType !== EntityType.Container,
    });

    useEffect(() => {
        const flag = (datasetCountOfContainer?.search?.total || 0) == 0;
        setIsParentContainer(flag);
    }, [datasetCountOfContainer]);

    useEffect(() => {
        const flag = (ownedDatasetCountOfContainer?.search?.total || 0) !== 0;
        setEnableUpload(flag || isAdmin);
    }, [ownedDatasetCountOfContainer]);

    function triggerDownload (showDownload) {
        setShowDownloadAsCsvModal(showDownload);
        setIsGlobal(isGlobal || false);
        setOrFilters(filters);
        setQuery(query);
        if (totalResults) {
            setTotalResults(totalResults);
        }else{
            setTotalResults(0);
        }
        if (viewUrn) {
            setViewUrn(viewUrn);
        }
    }
    return (
        <Dropdown
            trigger={['click']}
            overlay={
                <>
                    <StyledMenu selectable={false}>
                        <StyledMenuItem>
                            {setShowSelectMode && (
                          <SelectButton type="text" onClick={() => setShowSelectMode(true)}>
                              <FormOutlined />
                                    Bulk edit
                          </SelectButton>
                            )}
                        </StyledMenuItem>
                        <StyledMenuItem>
                            <DownloadAsCsvButton
                                isDownloadingCsv={isDownloadingCsv}
                                setShowDownloadAsCsvModal={(showDownload) => triggerDownload(showDownload)} // has to call function which will set the setters
                            />
                        </StyledMenuItem>
                        {entityType === EntityType.Container &&
                            !isParentContainer &&
                            isUploadPermissionEnabled &&
                            !isGlobal &&
                            (enableUpload || isLineagePermissionEnabled || isJoinPermissionEnabled) && (
                                <StyledMenuItem>
                                    <UploadCSVFileButton
                                        enableBusinessEnrichment={enableUpload}
                                        enableLineageEnrichment={isLineagePermissionEnabled}
                                        enableJoinEnrichment={isJoinPermissionEnabled}
                                    />
                                </StyledMenuItem>
                            )}
                    </StyledMenu>
                </>
            }
        >
            <MenuIcon className="ellipsis-button" />
        </Dropdown>
    );
}
