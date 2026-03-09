let users = new Set();

const registerUser = (userName) => {
  users.add(userName);
  console.log(`User registered: ${userName}`);
};

const unregisterUser = (userName) => {
  users.delete(userName);
  console.log(`User removed: ${userName}`);
};

const isUserNameTaken = (userName) => {
  return users.has(userName);
};

const isUserNameAvailable = (userName) => {
  return !isUserNameTaken(userName);
};

export { registerUser, unregisterUser, isUserNameTaken, isUserNameAvailable };
