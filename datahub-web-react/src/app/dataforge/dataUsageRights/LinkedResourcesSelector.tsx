import type { TableProps } from 'antd';
import { Form, Input, Popconfirm, Select, Spin, Table, Tooltip, Typography, message, Tag } from 'antd';
import React, { useEffect, useState, } from 'react';
import { useGetHcdpIdentityQuery } from '../../../graphql/hcdpIdentity.generated';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { Link } from 'react-router-dom';
import { CustomAvatar } from '../../shared/avatar';
import { useGetUserQuery } from '../../../graphql/user.generated';
import { AndFilterInput, DataPlatform, DataPlatformInstance, EntityType } from '../../../types.generated';

import { NewStyledButton } from '../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { isJsonString } from '../shared';
import { useGetAideAccount } from '../useGetAideAccount';
import { AccessRole, AccessStatus } from './AccessGroupManager';
import './DataAccessGroupRegistrationPage.less';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import styled from 'styled-components';
import { width } from '@src/app/lineage/constants';

export interface LinkedResourceRec {
	linkedResource: { linkedResourceName: string };
	platform: any;
	platformInstance: any;
	status: any;
	key: string;
	created?: { actor: string; time: number };
}

export interface PlatformOpts {
	urn: string;
	displayName: string;
}

export interface PlatformInstanceOpts {
	urn: string;
	instanceId: string;
	maxLength: number;
	regex: string;
}

const getInputFieldComponent = (dataIndex: string) => {
	switch (dataIndex) {
		case "linkedResources":
			return 'text';
		case "platform":
		case "platformInstance":
			return 'selection';
		default:
			return 'text';
	}
}

interface EditableCellProps extends React.HTMLAttributes<HTMLElement> {
	editable: boolean;
	dataIndex: string;
	title: any;
	inputType: 'text' | 'selection';
	record: LinkedResourceRec;
	value: any;
	index: number;
	disabled: boolean;
	options?: { label: any; value: any; }[];
	handleSave: (record: LinkedResourceRec) => void;
	handleChange?: (dataIndex: any, value: any) => void;
	setSearchQuery?: (value: any) => void;
}

const EditableCell = ({
	editable,
	dataIndex,
	title,
	inputType,
	record,
	index,
	children,
	value,
	disabled,
	options = [],
	handleSave,
	handleChange,
	setSearchQuery,
	...restProps
}: EditableCellProps) => {
	if (dataIndex === 'platformInstance' && options.length < 1 && record && isJsonString(record[dataIndex])) {
		const labelParsed = JSON.parse(record[dataIndex])
		options = [{
			label: labelParsed?.instanceId,
			value: record[dataIndex]
		}];

		handleChange && handleChange(dataIndex, record[dataIndex])
	}
	const inputNode = inputType === 'selection' ?
		<Select
			style={{ borderRadius: '4px', border: '1px solid #1B2F41' }}
			showSearch
			options={options || []}
			allowClear
			onSearch={(value) => {
				setSearchQuery && setSearchQuery(value);
			}}
			onChange={(option) => {
				handleChange && handleChange(dataIndex, option);
			}}
			disabled={options?.length == 0 || false}
			placeholder={`Select ${title}`}
		/> :
		<Input
			style={{ borderRadius: '4px', border: '1px solid #1B2F41' }}
			disabled={disabled}
			defaultValue={dataIndex === 'linkedResource' && record.linkedResource?.linkedResourceName
				? record.linkedResource.linkedResourceName
				: value || ''}
			placeholder={dataIndex !== 'status' ? `Add ${title}` : ""}
			onChange={(e) => {
				if (dataIndex === 'linkedResource') {
					handleChange && handleChange(dataIndex, { linkedResourceName: e.target.value });
				} else {
					const newValue = e.target.value;
					handleChange && handleChange(dataIndex, newValue);
				}

			}}
		/>

	return (
		<td {...restProps}>
			{editable ? (
				<Form.Item
					name={dataIndex}
					style={{ padding: "15px 0px" }}
					rules={[
						{
							required: dataIndex !== 'status',
							message: `Please Input ${title}!`,
						},
					]}
				>
					{inputNode}
				</Form.Item>
			) : (
				children
			)}
		</td>
	);
};

type UserPropsWithString = {
	user: string;
};
const UserTag = styled(Tag)`
    padding: 2px;
    padding-right: 6px;
    margin-bottom: 8px;
    display: inline-flex;
    align-items: center;
`;
export const UserPreviewAsString = ({ user }: UserPropsWithString) => {
	const { data } = useGetUserQuery({ variables: { urn: user, groupsCount: 1 } });
	const name = data?.corpUser?.info?.displayName || data?.corpUser?.info?.fullName || '';
	const pictureLink = data?.corpUser?.editableProperties?.pictureLink || undefined;
	return (
		<UserTag>
			<Link to={`/user/${data?.corpUser?.urn}`}>
				<CustomAvatar name={name} photoUrl={pictureLink} useDefaultAvatar={false} />
				<Tooltip placement="top" title={name}>
					{name}
				</Tooltip>
			</Link>
		</UserTag>
	);
};

export const LinkedResourcesSelector = (
	{
		hideAddResource,
		userData,
		allowedRole,
		dataAccessGroupId,
		linkedResources,
		setLinkedResources,
		setLinkedResourcesChanges,
		linkedResourcesChanges,
		aideCompliant,
		isProfileAccessGroupPage,
		setLinkedResourcesFromDB,
	}: {
		hideAddResource: any,
		userData: any,
		allowedRole: any,
		dataAccessGroupId: any,
		linkedResources: any,
		setLinkedResources: any,
		setLinkedResourcesChanges: any,
		linkedResourcesChanges?: boolean,
		aideCompliant: any,
		isProfileAccessGroupPage?: boolean,
		setLinkedResourcesFromDB?: (data: LinkedResourceRec[]) => void
	}
) => {
	const [form] = Form.useForm();
	const [editingKey, setEditingKey] = useState('');
	const [nextKey, setNextKey] = useState(linkedResources.length);
	const user = useGetAuthenticatedUser();

	useEffect(() => {
		setNextKey(linkedResources?.length)
	}, [linkedResources]);

	const hcdpIdentityUrn = 'urn:li:hcdpIdentity:'.concat(dataAccessGroupId || '');

	const [selectedPlatform, setSelectedPlatform] = useState<any>('');
	const [selectedPlatformInstance, setSelectedPlatformInstance] = useState<any>('');

	useEffect(() => {
		let newSearchFilter = [] as AndFilterInput[];
		newSearchFilter = [{
			and: [
				{
					field: "enableLinkedResources",
					values: ["true"] // only allow platform instances that have linked resources enabled
				},
			]
		}];
		setSearchFilter(newSearchFilter);
	}, []);

	function resetSelectedPlatformAndInstance() {
		setSelectedPlatform('');
		setSelectedPlatformInstance('');
	}

	const {
		data: linkedResourceData,
		loading: linkedResourceLoading,
	} = useGetHcdpIdentityQuery({
		variables: {
			urn: hcdpIdentityUrn,
		},
		skip: !dataAccessGroupId || dataAccessGroupId === '',
	});

	function isUserApprovedAdmin(user, userList) {
		return userList?.some(
			(member) =>
				member?.user?.associatedUrn === user?.corpUser?.urn &&
				member?.role === AccessRole.Admin &&
				member?.status === AccessStatus.Approved
		);
	}
	const [hasLinkedResourceData, setHasLinkedResourceData] = useState(Boolean);
	useEffect(() => {
		if (!linkedResourceData) {
			return;
		}
		setHasLinkedResourceData(true);
		const lrList: LinkedResourceRec[] = [];
		let index = 0;
		linkedResourceData.hcdpIdentity?.linkedResources?.forEach((linkedResource) => {
			if (!linkedResource || !linkedResourceData.hcdpIdentity?.linkedResources?.length) {
				setHasLinkedResourceData(false);
				return;
			}
			const customProperties = linkedResource.platformInstance?.properties?.customProperties || [];
			let maxLengthVal = "0";
			let regexVal = "";

			// Extract maxLength from customProperties
			if (Array.isArray(customProperties)) {
				customProperties.forEach((property) => {
					if (property.key === 'linkedResourceValidationConfig.maxLength') {
						maxLengthVal = property.value || "0";
					}

					if (property.key === 'linkedResourceValidationConfig.pattern') {
						regexVal = property.value || "";
					}
				});
			}

			linkedResource.resources?.forEach((resource) => {
				const platformInstanceVal: PlatformInstanceOpts = {
					urn: linkedResource.platformInstance?.urn ?? "",
					instanceId: linkedResource.platformInstance?.instanceId ?? "",
					maxLength: parseInt(maxLengthVal, 10) || 0,
					regex: regexVal,
				};

				const platformVal: PlatformOpts = {
					urn: linkedResource?.platformInstance?.platform?.urn ?? "",
					displayName: linkedResource?.platformInstance?.platform?.properties?.displayName ?? "",
				};

				lrList.push({
					key: index.toString(),
					linkedResource: { linkedResourceName: resource?.linkedResourceName },
					platform: JSON.stringify(platformVal),
					platformInstance: JSON.stringify(platformInstanceVal),
					status: "-",
					created: resource?.created,
				} as LinkedResourceRec);
				index++;
			})
		})

		setLinkedResources(lrList);
		if (setLinkedResourcesFromDB) {
			setLinkedResourcesFromDB(lrList);
		}
	}, [linkedResourceData]);

	const isEditing = (record: LinkedResourceRec) => record.key === editingKey;

	const edit = (record: Partial<LinkedResourceRec> & { key: React.Key }) => {
		const parsedValue = isJsonString(record?.platformInstance) ? JSON.parse(record?.platformInstance) : null;
		setMaxLength(parsedValue?.maxLength || 0);
		setRegex(parsedValue?.regex || '');
		setSelectedPlatform(record.platform);
		form.setFieldsValue({
			linkedResource: record.linkedResource?.linkedResourceName || '',
			platform: record.platform || '',
			platformInstance: record.platformInstance || '',
			status: record.status || '',
		});
		setEditingKey(record.key);
	};

	const cancel = (record: LinkedResourceRec) => {
		if (record?.key === editingKey &&
			(
				record?.linkedResource.linkedResourceName === '' ||
				record?.platform === '' ||
				record?.platformInstance === '' ||
				record?.status === ''
			)
		) {
			const newData = linkedResources.filter((item) => item.key !== record.key);
			setLinkedResources(newData);
			setEditingKey('');
			return;
		}

		setLinkedResources(linkedResources);
		setEditingKey('');
		resetSelectedPlatformAndInstance();
	};

	const handleDelete = (key: React.Key) => {
		const newData = linkedResources.filter((item) => item.key !== key);
		setLinkedResources(newData);
		setLinkedResourcesChanges(true);
		resetSelectedPlatformAndInstance();
	};

	const handleAdd = () => {
		setEditingKey(nextKey.toString());
		const newData: LinkedResourceRec = {
			key: nextKey.toString(),
			linkedResource: { linkedResourceName: '' },
			platform: '',
			platformInstance: '',
			status: ''
		};
		setNextKey(nextKey + 1);
		setLinkedResources([...linkedResources, newData]);
		resetSelectedPlatformAndInstance();
		form.resetFields();
	};

	const handleSave = async (key: React.Key) => {
		try {
			if (stopSave) {
				message.destroy();
				message.error(`Invalid Linked Resource. Learn more and view supported patterns in the HCP Data Catalog Docs.`);
				return;
			}
			setStopSave(false);
			const row = (await form.validateFields()) as LinkedResourceRec;
			const newData = [...linkedResources];
			const index = newData.findIndex((item) => key === item.key);
			if (index > -1) {
				const item = newData[index];
				newData.splice(index, 1, {
					...item,
					...row,
					linkedResource: {
						linkedResourceName: row.linkedResource,
					},
				});
				setLinkedResources(newData);
				setLinkedResourcesChanges(true);
				setEditingKey('');
				resetSelectedPlatformAndInstance();
			} else {
				newData.push({
					...row,
					linkedResource: {
						linkedResourceName: row.linkedResource,
					},
				});
				setLinkedResources(newData);
				setLinkedResourcesChanges(true);
				setEditingKey('');
				resetSelectedPlatformAndInstance();
			}
		} catch (errInfo) {
			message.error({ content: errInfo, duration: 3 });
		}
		setMaxLength(0)
		setRegex('');
	};

	const columns = [
		{
			title: 'Linked Resources',
			dataIndex: 'linkedResource',
			editable: true,
			ellipsis: {
				showTitle: false,
			},
			render: (linkedResource, record) => {
				if (!linkedResource || !linkedResource.linkedResourceName) {
					return <span style={{ color: "red" }}>Invalid Resource</span>;
				}
				return (
					<Tooltip placement="topLeft" title={linkedResource.linkedResourceName}>
						{linkedResource.linkedResourceName} {!record?.status && <Tag style={{ marginLeft: "5px" }} color="success">NEW</Tag>}
					</Tooltip>
				);
			},
		},
		{
			title: 'Platform',
			dataIndex: 'platform',
			editable: true,
			ellipsis: {
				showTitle: false,
			},
			render: (platform) => (
				<Tooltip placement="topLeft" title={isJsonString(platform) && JSON.parse(platform)?.displayName}>
					{isJsonString(platform) && JSON.parse(platform)?.displayName}
				</Tooltip>
			),
		},
		{
			title: 'Platform Instance',
			dataIndex: 'platformInstance',
			editable: true,
			ellipsis: {
				showTitle: false,
			},
			render: (platformInstance) => (
				<Tooltip placement="topLeft" title={isJsonString(platformInstance) && JSON.parse(platformInstance)?.instanceId}>
					{isJsonString(platformInstance) && JSON.parse(platformInstance)?.instanceId}
				</Tooltip>
			),
		},
		...(hideAddResource ? [
			{
				title: 'Created By',
				dataIndex: 'createdActor',
				width: '25%',
				render: (_, record) => {
					if (!record.created) {
						return null; // Only show for existing resources
					}
					const actor = record.created.actor.split(':').pop();
					return (
						<Tooltip placement="topLeft" title={record.created.actor}>
							<UserPreviewAsString user={record.created.actor} />
						</Tooltip>
					);
				},
			},
			{
				title: 'Created On',
				dataIndex: 'createdTime',
				render: (_, record) => {
					if (!record.created) {
						return null; // Only show for existing resources
					}
					const createdDate = new Date(record.created.time);
					const formattedTime = `${(createdDate.getMonth() + 1).toString().padStart(2, '0')}/${createdDate.getDate().toString().padStart(2, '0')}/${createdDate.getFullYear()}`;
					return (
						<Tooltip placement="topLeft" title={formattedTime}>
							{formattedTime}
						</Tooltip>
					);
				},
			},
		] : []),
		...(
			!hideAddResource && (allowedRole !== AccessRole.None || isUserApprovedAdmin(user, userData)) && aideCompliant ?
				[{
					title: 'Actions',
					dataIndex: 'actions',
					render: (_: any, record: LinkedResourceRec) => {
						const editable = isEditing(record);
						return editable ? (
							<span>
								<Typography.Link onClick={() => handleSave(record.key)} style={{ marginInlineEnd: 8 }} id='recs-table-save'>
									Save
								</Typography.Link>
								<Popconfirm title="Sure to cancel?" onConfirm={() => cancel(record)}>
									<a id='recs-table-cancel'>Cancel</a>
								</Popconfirm>
							</span>
						) : (
							<>
								<Typography.Link disabled={editingKey !== ''} onClick={() => edit(record)} style={{ marginInlineEnd: 8 }} id='recs-table-edit'>
									Edit
								</Typography.Link>
								<Popconfirm title="Sure to delete?" onConfirm={() => handleDelete(record.key)}>
									<span className={editingKey !== '' ? 'disabled-cursor' : ''}>
										<a style={{ color: "#ff4d4f" }} className={editingKey !== '' ? 'disabled-cursor' : ''} id='recs-table-delete'>
											Delete
										</a>
									</span>
								</Popconfirm>
							</>
						);
					},
				}] : []
		),
	];

	const [platformOptions, setPlatformOptions] = useState<any[]>([]);
	const [platformInstanceOptions, setPlatformInstanceOptions] = useState<any[]>([]);
	const [platformInstancesMap, setPlatformInstancesMap] = useState<Map<string, PlatformInstanceOpts[]>>(new Map());
	const [searchQuery, setSearchQuery] = useState<string>('');
	const [searchFilter, setSearchFilter] = useState<AndFilterInput[]>([]);
	// fetch the platforms
	const {
		data: platformsData,
		loading: platformsLoading,
		error: platformsError,
	} = useGetSearchResultsQuery({
		variables: {
			input: {
				count: 200,
				type: EntityType.DataPlatform,
				query: searchQuery?.length < 3 ? '*' : `${searchQuery}*`,
			},
		},
	});

	// Fetch platform instances
	const {
		data: platformInstancesData,
		loading: platformInstancesLoading,
		error: platformInstancesError,
	} = useGetSearchResultsQuery({
		variables: {
			input: {
				type: EntityType.DataPlatformInstance,
				query: searchQuery?.length < 3 ? '*' : `${searchQuery}*`,
				orFilters: searchFilter,
			},
		},
	});

	const [maxLength, setMaxLength] = useState<any>('');
	const [regex, setRegex] = useState<any>('');
	const [stopSave, setStopSave] = useState<any>('');

	useEffect(() => {
		if (maxLength > 0 || regex) {
			form.validateFields(['linkedResources']).then(() => {
				const linkedResourceValue = form.getFieldValue('linkedResource');
				if (linkedResourceValue) {
					if ((maxLength > 0 && linkedResourceValue.length > maxLength) || (regex && !new RegExp(regex).test(linkedResourceValue))) {
						setStopSave(true);
					} else {
						setStopSave(false);
					}
				}
			})
		}
	}, [maxLength, regex]);



	useEffect(() => {
		if (platformsError || platformsLoading || platformInstancesError || platformInstancesLoading) {
			return;
		}
		// Extract platform URNs from platform instances
		const platformInstanceUrns = new Set(
			platformInstancesData?.search?.searchResults?.map((result) => {
				const platformInstance = result.entity as DataPlatformInstance;
				return platformInstance?.platform?.urn; // Get the platform URN associated with the instance
			})
		);

		// Filter platforms that have associated platform instances
		const platformOpts: any[] = [];
		platformsData?.search?.searchResults?.forEach((result) => {
			const platform = result.entity as DataPlatform;
			if (platformInstanceUrns.has(platform?.urn)) {
				// Only include platforms with associated platform instances
				const platformVal: PlatformOpts = {
					urn: platform?.urn,
					displayName: platform?.properties?.displayName ?? '',
				};
				platformOpts.push({
					value: JSON.stringify(platformVal),
					label: platform?.properties?.displayName,
				});
			}
		});

		setPlatformOptions(platformOpts || []);
	}, [platformsData, platformsError, platformsLoading, platformInstancesData, platformInstancesError, platformInstancesLoading]);


	useEffect(() => {
		if (platformInstancesError || platformInstancesLoading) {
			return;
		}
		if (platformInstancesData) {
			const cache = new Map<string, PlatformInstanceOpts[]>();
			platformInstancesData.search?.searchResults?.forEach((result) => {
				const platformInstance = result.entity as DataPlatformInstance;
				const platformUrn = platformInstance?.platform?.urn;

				if (platformUrn) {
					const customProperties = platformInstance?.properties?.customProperties || [];
					let maxLengthVal = "0";
					let regexVal = "";

					// Extract maxLength from customProperties
					if (Array.isArray(customProperties)) {
						customProperties.forEach((property) => {
							if (property.key === 'linkedResourceValidationConfig.maxLength') {
								maxLengthVal = property.value || "0";
							}

							if (property.key === 'linkedResourceValidationConfig.pattern') {
								regexVal = property.value || "";
							}
						});
					}

					const instance: PlatformInstanceOpts = {
						urn: platformInstance?.urn,
						instanceId: platformInstance?.instanceId,
						maxLength: parseInt(maxLengthVal, 10) || 0,
						regex: regexVal
					};

					if (platformInstance?.properties?.enableLinkedResources === true) {
						if (!cache.has(platformUrn)) {
							cache.set(platformUrn, []);
						}
						cache.get(platformUrn)?.push(instance);
					}
				}
			});
			setPlatformInstancesMap(cache); // Cache the platform instances
		}
	}, [platformInstancesData, platformInstancesError, platformInstancesLoading]);

	const handleChange = (dataIndex, value) => {
		if (dataIndex === 'platform') {
			const platformUrn = isJsonString(value) ? JSON.parse(value)?.urn : null;

			if (platformUrn && platformInstancesMap.has(platformUrn)) {
				const instances = platformInstancesMap.get(platformUrn) || [];
				const instanceOptions = instances.map((instance) => ({
					value: JSON.stringify(instance),
					label: instance.instanceId,
					maxLength: instance.maxLength,
					regex: instance.regex,
				}));
				setPlatformInstanceOptions(instanceOptions);
			} else {
				setPlatformInstanceOptions([]);
			}

			form.setFieldsValue({ platformInstance: '' });
		} else if (dataIndex === 'platformInstance') {
			setSelectedPlatformInstance(value);

			const parsedValue = isJsonString(value) ? JSON.parse(value) : null;
			setMaxLength(parsedValue?.maxLength || 0);
			setRegex(parsedValue?.regex || '');
		}

		else if (dataIndex === 'linkedResource') {
			if ((maxLength && value.linkedResourceName.length > maxLength) || (regex && !new RegExp(regex).test(value.linkedResourceName))) {
				setStopSave(true);
			} else {
				setStopSave(false);
			}
		}

		setSearchQuery('');
	}

	const mergedColumns: TableProps<LinkedResourceRec>['columns'] = columns.map((col) => {
		if (!col.editable) {
			return col;
		}
		return {
			...col,
			onCell: (record: LinkedResourceRec) => ({
				record,
				inputType: getInputFieldComponent(col.dataIndex),
				dataIndex: col.dataIndex,
				title: col.title,
				editable: isEditing(record),
				disabled: col.dataIndex === 'status',
				options: col.dataIndex === 'platform' ? platformOptions : col.dataIndex === 'platformInstance' ? platformInstanceOptions : [],
				handleSave,
				handleChange,
				setSearchQuery,
			}),
		};
	});

	return (
		<div>
			<Form form={form}>
				<div style={{ marginTop: "10px", display: 'flex' }}>
					{
						!hideAddResource && (allowedRole !== AccessRole.None || isUserApprovedAdmin(user, userData)) && aideCompliant &&
						<NewStyledButton
							disabled={editingKey !== '' || (allowedRole === AccessRole.None && !isUserApprovedAdmin(user, userData))}
							isPrimary
							baseColor="#0066F5"
							onClick={handleAdd}
						>
							Add Linked Resource
						</NewStyledButton>
					}
				</div>
				<Spin spinning={linkedResourceLoading}>
					<StyledTable
						style={{ paddingTop: "20px", display: 'flex', justifyContent: 'flex-end' }}
						components={{
							body: { cell: EditableCell },
						}}
						locale={{
							emptyText: 'No Linked Resources Added',
						}}
						dataSource={linkedResources}
						columns={mergedColumns}
						rowClassName="editable-row"
						pagination={{
							simple: true,
							position: ['bottomRight'],
							size: 'default',
							showSizeChanger: false,
							pageSize: 15
						}}
					/>
				</Spin>
			</Form>
		</div>

	);
};